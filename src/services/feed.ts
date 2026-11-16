import { createClient } from "@/lib/supabase/client";
import { CoupleStory, CouplePost, StoryReaction, PostComment } from "@/types/database";
import { isMockMode, getMockStore, saveMockStore, getCurrentMockProfile } from "@/lib/mockData";

// Helper event to notify listeners of feed updates
export function notifyFeedUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("kala_feed_updated"));
  }
}

// ==============================================================================
// 1. STORIES (CERITA)
// ==============================================================================

export async function getActiveStories(coupleId: string): Promise<CoupleStory[]> {
  if (isMockMode()) {
    const store = getMockStore();
    const now = new Date().toISOString();
    return (store.stories || []).filter(
      (s) => s.couple_id === coupleId && s.expires_at > now
    );
  }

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

  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const previewUrl = URL.createObjectURL(file);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

    const newStory: CoupleStory = {
      id: `story-${Date.now()}`,
      couple_id: coupleId,
      user_id: me.id,
      media_url: previewUrl,
      media_type: isVideo ? "video" : "image",
      caption: caption?.trim() || null,
      reactions: [],
      created_at: now.toISOString(),
      expires_at: expiresAt,
      duration: storyDuration,
      start_time: storyStartTime,
    };

    if (!store.stories) store.stories = [];
    store.stories.push(newStory);
    saveMockStore(store);
    notifyFeedUpdated();
    return newStory;
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const ext = file.name.split(".").pop();
  const filePath = `stories/${coupleId}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("public_vault")
    .upload(filePath, file, { cacheControl: "3600", upsert: true });

  if (uploadError) throw new Error(uploadError.message);

  const { data: urlData } = supabase.storage.from("public_vault").getPublicUrl(filePath);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("couple_stories")
    .insert({
      couple_id: coupleId,
      user_id: user.id,
      media_url: urlData.publicUrl,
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
  return data as CoupleStory;
}

export async function reactToStory(
  storyId: string,
  reaction: string,
  text?: string
): Promise<CoupleStory> {
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const story = (store.stories || []).find((s) => s.id === storyId);
    if (!story) throw new Error("Cerita tidak ditemukan");

    if (!story.reactions) story.reactions = [];
    const newReaction: StoryReaction = {
      id: `sr-${Date.now()}`,
      user_id: me.id,
      reaction,
      text: text?.trim() || null,
      created_at: new Date().toISOString(),
    };
    story.reactions.push(newReaction);
    saveMockStore(store);
    notifyFeedUpdated();
    return story;
  }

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
  return data as CoupleStory;
}

export async function deleteStory(storyId: string): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    store.stories = (store.stories || []).filter((s) => s.id !== storyId);
    saveMockStore(store);
    notifyFeedUpdated();
    return;
  }

  const supabase = createClient();
  const { error } = await supabase.from("couple_stories").delete().eq("id", storyId);
  if (error) throw new Error(error.message);
  notifyFeedUpdated();
}

// ==============================================================================
// 2. POSTS (FEED LINIMASA)
// ==============================================================================

export async function getCouplePosts(coupleId: string): Promise<CouplePost[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return (store.posts || []).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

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

  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    if (file) {
      mediaUrl = URL.createObjectURL(file);
    }
    const now = new Date().toISOString();

    const newPost: CouplePost = {
      id: `post-${Date.now()}`,
      couple_id: coupleId,
      author_id: me.id,
      caption: caption.trim(),
      media_url: mediaUrl,
      likes: [],
      comments: [],
      moment_date: momentDate || now.split("T")[0],
      created_at: now,
      updated_at: now,
    };

    if (!store.posts) store.posts = [];
    store.posts.unshift(newPost);
    saveMockStore(store);
    notifyFeedUpdated();
    return newPost;
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  if (file) {
    const ext = file.name.split(".").pop();
    const filePath = `posts/${coupleId}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("public_vault")
      .upload(filePath, file, { cacheControl: "3600", upsert: true });

    if (uploadError) throw new Error(uploadError.message);
    const { data: urlData } = supabase.storage.from("public_vault").getPublicUrl(filePath);
    mediaUrl = urlData.publicUrl;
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
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const post = (store.posts || []).find((p) => p.id === postId);
    if (!post) throw new Error("Postingan tidak ditemukan");

    if (!post.likes) post.likes = [];
    const idx = post.likes.indexOf(me.id);
    if (idx > -1) {
      post.likes.splice(idx, 1);
    } else {
      post.likes.push(me.id);
    }
    saveMockStore(store);
    notifyFeedUpdated();
    return post;
  }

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

  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const post = (store.posts || []).find((p) => p.id === postId);
    if (!post) throw new Error("Postingan tidak ditemukan");

    if (!post.comments) post.comments = [];
    const newComment: PostComment = {
      id: `cmt-${Date.now()}`,
      post_id: postId,
      user_id: me.id,
      content: content.trim(),
      created_at: new Date().toISOString(),
    };
    post.comments.push(newComment);
    saveMockStore(store);
    notifyFeedUpdated();
    return post;
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    store.posts = (store.posts || []).filter((p) => p.id !== postId);
    saveMockStore(store);
    notifyFeedUpdated();
    return;
  }

  const supabase = createClient();
  const { error } = await supabase.from("couple_posts").delete().eq("id", postId);
  if (error) throw new Error(error.message);
  notifyFeedUpdated();
}
