import { createClient } from "@/lib/supabase/client";
import { CoupleStory, CouplePost, StoryReaction, PostComment } from "@/types/database";
import { uploadPublicMedia, isCloudinaryUrl, deleteFromCloudinary } from "@/lib/cloudinary";
import { notifyPartnerPush } from "@/services/push";

// Helper event to notify listeners of feed updates
export function notifyFeedUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("kala_feed_updated"));
  }
}

// ==============================================================================
// 1. STORIES (CERITA)
// ==============================================================================

let storyCleanupInFlight = false;
let lastStoryCleanupAt = 0;
const STORY_CLEANUP_COOLDOWN_MS = 60 * 1000;

export async function cleanupExpiredStories(coupleId: string): Promise<void> {
  if (storyCleanupInFlight || Date.now() - lastStoryCleanupAt < STORY_CLEANUP_COOLDOWN_MS) {
    return;
  }

  storyCleanupInFlight = true;
  lastStoryCleanupAt = Date.now();

  try {
    const supabase = createClient();
    const now = new Date().toISOString();
    const { data: expired, error } = await supabase
      .from("couple_stories")
      .select("id, media_url")
      .eq("couple_id", coupleId)
      .lte("expires_at", now);

    if (error || !expired || expired.length === 0) return;

    await Promise.allSettled(
      expired
        .filter((s) => s.media_url && isCloudinaryUrl(s.media_url))
        .map((s) => deleteFromCloudinary(s.media_url))
    );

    await supabase
      .from("couple_stories")
      .delete()
      .in(
        "id",
        expired.map((s) => s.id)
      );
  } catch (err) {
    console.warn("Background story cleanup error:", err);
  } finally {
    storyCleanupInFlight = false;
  }
}

export async function getActiveStories(coupleId: string): Promise<CoupleStory[]> {
  void cleanupExpiredStories(coupleId);

  const supabase = createClient();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("couple_stories")
    .select("*")
    .eq("couple_id", coupleId)
    .gt("expires_at", now)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as CoupleStory[]) || [];
}

export async function createStory(
  coupleId: string,
  file: File,
  caption?: string,
  duration?: number,
  startTime?: number
): Promise<CoupleStory> {
  const isVideo = file.type.startsWith("video");
  const storyDuration = isVideo ? Math.min(30, duration || 30) : undefined;
  const storyStartTime = isVideo ? (startTime || 0) : undefined;

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const ext = file.name.split(".").pop();
  const filePath = `stories/${coupleId}/${Date.now()}.${ext}`;
  const mediaUrl = await uploadPublicMedia(file, `kala/stories/${coupleId}`, filePath);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("couple_stories")
    .insert({
      couple_id: coupleId,
      user_id: user.id,
      media_url: mediaUrl,
      media_type: isVideo ? "video" : "image",
      caption: caption?.trim() || null,
      created_at: now.toISOString(),
      expires_at: expiresAt,
      duration: storyDuration,
      start_time: storyStartTime,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  notifyFeedUpdated();
  notifyPartnerPush({
    title: "Cerita Baru ✨",
    body: caption?.trim()
      ? `Cerita baru: "${caption.trim()}"`
      : "Pasanganmu baru saja membagikan cerita baru",
    url: "/",
    tag: "kala-story",
  });
  return data as CoupleStory;
}

export async function reactToStory(
  storyId: string,
  reaction: string,
  text?: string
): Promise<CoupleStory> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data: story, error: fetchErr } = await supabase
    .from("couple_stories")
    .select("*")
    .eq("id", storyId)
    .single();

  if (fetchErr || !story) throw new Error("Cerita tidak ditemukan");

  const currentReactions: StoryReaction[] = (story.reactions as StoryReaction[]) || [];
  currentReactions.push({
    id: `sr-${Date.now()}`,
    user_id: user.id,
    reaction,
    text: text?.trim() || null,
    created_at: new Date().toISOString(),
  });

  const { data, error } = await supabase
    .from("couple_stories")
    .update({ reactions: currentReactions })
    .eq("id", storyId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  notifyFeedUpdated();
  notifyPartnerPush({
    title: "Cerita Baru ✨",
    body: caption?.trim()
      ? `Cerita baru: "${caption.trim()}"`
      : "Pasanganmu baru saja membagikan cerita baru",
    url: "/",
    tag: "kala-story",
  });
  return data as CoupleStory;
}

export async function deleteStory(storyId: string): Promise<void> {
  const supabase = createClient();
  const { data: story } = await supabase
    .from("couple_stories")
    .select("media_url")
    .eq("id", storyId)
    .maybeSingle();

  if (story?.media_url && isCloudinaryUrl(story.media_url)) {
    await deleteFromCloudinary(story.media_url);
  }

  const { error } = await supabase.from("couple_stories").delete().eq("id", storyId);
  if (error) throw new Error(error.message);
  notifyFeedUpdated();
}

// ==============================================================================
// 2. POSTS (FEED LINIMASA)
// ==============================================================================

export async function getCouplePosts(coupleId: string): Promise<CouplePost[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("couple_posts")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as CouplePost[]) || [];
}

export async function createPost(
  coupleId: string,
  file: File | null,
  caption: string,
  momentDate?: string
): Promise<CouplePost> {
  let mediaUrl: string | null = null;

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  if (file) {
    const ext = file.name.split(".").pop();
    const filePath = `posts/${coupleId}/${Date.now()}.${ext}`;
    mediaUrl = await uploadPublicMedia(file, `kala/posts/${coupleId}`, filePath);
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("couple_posts")
    .insert({
      couple_id: coupleId,
      author_id: user.id,
      caption: caption.trim(),
      media_url: mediaUrl,
      moment_date: momentDate || now.split("T")[0],
      likes: [],
      comments: [],
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  notifyFeedUpdated();
  return data as CouplePost;
}

export async function toggleLikePost(postId: string): Promise<CouplePost> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data: post, error: fetchErr } = await supabase
    .from("couple_posts")
    .select("*")
    .eq("id", postId)
    .single();

  if (fetchErr || !post) throw new Error("Postingan tidak ditemukan");

  const likes: string[] = (post.likes as string[]) || [];
  const idx = likes.indexOf(user.id);
  if (idx > -1) {
    likes.splice(idx, 1);
  } else {
    likes.push(user.id);
  }

  const { data, error } = await supabase
    .from("couple_posts")
    .update({ likes })
    .eq("id", postId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  notifyFeedUpdated();
  return data as CouplePost;
}

export async function addCommentToPost(postId: string, content: string): Promise<CouplePost> {
  if (!content.trim()) throw new Error("Komentar tidak boleh kosong");

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data: post, error: fetchErr } = await supabase
    .from("couple_posts")
    .select("*")
    .eq("id", postId)
    .single();

  if (fetchErr || !post) throw new Error("Postingan tidak ditemukan");

  const comments: PostComment[] = (post.comments as PostComment[]) || [];
  comments.push({
    id: `cmt-${Date.now()}`,
    post_id: postId,
    user_id: user.id,
    content: content.trim(),
    created_at: new Date().toISOString(),
  });

  const { data, error } = await supabase
    .from("couple_posts")
    .update({ comments })
    .eq("id", postId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  notifyFeedUpdated();
  return data as CouplePost;
}

export async function deletePost(postId: string): Promise<void> {
  const supabase = createClient();
  const { data: post } = await supabase
    .from("couple_posts")
    .select("media_url")
    .eq("id", postId)
    .maybeSingle();

  if (post?.media_url && isCloudinaryUrl(post.media_url)) {
    await deleteFromCloudinary(post.media_url);
  }

  const { error } = await supabase.from("couple_posts").delete().eq("id", postId);
  if (error) throw new Error(error.message);
  notifyFeedUpdated();
}
