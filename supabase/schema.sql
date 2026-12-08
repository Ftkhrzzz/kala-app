-- ==============================================================================
-- KALA: Supabase Database Schema & RLS Policies
-- ==============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    partner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    passcode_hash TEXT,
    text_key_hash TEXT,
    invite_code TEXT UNIQUE,
    avatar_url TEXT,
    customization JSONB DEFAULT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS customization JSONB DEFAULT NULL;

-- 2. COUPLES TABLE
CREATE TABLE IF NOT EXISTS public.couples (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user1_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user2_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user1_nickname_for_user2 TEXT,
    user2_nickname_for_user1 TEXT,
    active_cooldown_session_id UUID,
    hidden_vault_password_hash TEXT,
    pending_hidden_password_hash TEXT,
    hidden_password_change_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    hidden_password_change_requested_at TIMESTAMPTZ,
    unlink_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    unlink_requested_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_couple UNIQUE (user1_id, user2_id),
    CONSTRAINT different_users CHECK (user1_id <> user2_id)
);

ALTER TABLE public.couples
    ADD COLUMN IF NOT EXISTS hidden_vault_password_hash TEXT,
    ADD COLUMN IF NOT EXISTS pending_hidden_password_hash TEXT,
    ADD COLUMN IF NOT EXISTS hidden_password_change_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS hidden_password_change_requested_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS unlink_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS unlink_requested_at TIMESTAMPTZ;

-- 3. VAULT FOLDERS
CREATE TABLE IF NOT EXISTS public.vault_folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    is_hidden BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. VAULT ITEMS
CREATE TABLE IF NOT EXISTS public.vault_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    folder_id UUID REFERENCES public.vault_folders(id) ON DELETE SET NULL,
    uploader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    file_path TEXT NOT NULL,
    file_type TEXT NOT NULL CHECK (file_type IN ('image', 'video')),
    caption TEXT,
    is_hidden BOOLEAN DEFAULT FALSE NOT NULL,
    is_highlight BOOLEAN DEFAULT FALSE NOT NULL,
    delete_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    delete_requested_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.vault_items
    ADD COLUMN IF NOT EXISTS delete_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS delete_requested_at TIMESTAMPTZ;

-- 5. MOOD ENTRIES
CREATE TABLE IF NOT EXISTS public.mood_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    value INTEGER NOT NULL CHECK (value >= 1 AND value <= 5),
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. LOVE TANK ENTRIES
CREATE TABLE IF NOT EXISTS public.love_tank_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    value INTEGER NOT NULL CHECK (value >= 1 AND value <= 100),
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. EMERGENCY HUG REQUESTS
CREATE TABLE IF NOT EXISTS public.hug_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'completed')),
    requested_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    acknowledged_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

-- 8. COOL-DOWN SESSIONS
CREATE TABLE IF NOT EXISTS public.cool_down_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    started_by_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'cancelled')),
    start_time TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    end_time TIMESTAMPTZ,
    initial_issue TEXT,
    shared_notes TEXT
);

-- Add Foreign Key constraint to couples for active_cooldown_session_id (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_active_cooldown_session'
    ) THEN
        ALTER TABLE public.couples
            ADD CONSTRAINT fk_active_cooldown_session
            FOREIGN KEY (active_cooldown_session_id)
            REFERENCES public.cool_down_sessions(id)
            ON DELETE SET NULL;
    END IF;
END $$;

-- 9. RECONCILIATION LOGS
CREATE TABLE IF NOT EXISTS public.reconciliation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.cool_down_sessions(id) ON DELETE CASCADE,
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    agreement_text TEXT NOT NULL,
    resolved_by_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    delete_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    delete_requested_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.reconciliation_logs
    ADD COLUMN IF NOT EXISTS delete_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS delete_requested_at TIMESTAMPTZ;

-- 10. DATE WHEEL OPTIONS
CREATE TABLE IF NOT EXISTS public.date_wheel_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 11. TIME CAPSULES
CREATE TABLE IF NOT EXISTS public.time_capsules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    reveal_date TIMESTAMPTZ NOT NULL,
    is_revealed BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 12. BUCKET LIST ITEMS
CREATE TABLE IF NOT EXISTS public.bucket_list_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    item_text TEXT NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE NOT NULL,
    completed_by_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 13. PARTNER INTERACTION THREADS (Status Replies & Battery Boosts)
CREATE TABLE IF NOT EXISTS public.partner_threads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    initiator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reply_text TEXT NOT NULL,
    reaction TEXT,
    reaction_text TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'passed', 'completed')),
    boost_amount INTEGER,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mood_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.love_tank_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hug_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cool_down_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reconciliation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.date_wheel_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bucket_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_threads ENABLE ROW LEVEL SECURITY;

-- Helper function to check couple membership
CREATE OR REPLACE FUNCTION public.is_couple_member(c_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.couples
        WHERE id = c_id
          AND (user1_id = auth.uid() OR user2_id = auth.uid())
    );
END;
$$;

-- Helper function to get user's couple_id
CREATE OR REPLACE FUNCTION public.get_user_couple_id(u_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT id FROM public.couples
    WHERE user1_id = u_id OR user2_id = u_id
    LIMIT 1;
$$;

-- Helper function to get current user's partner_id safely (avoids RLS recursion on profiles)
CREATE OR REPLACE FUNCTION public.get_my_partner_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT partner_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Profiles Policies
DROP POLICY IF EXISTS "Users can view own profile and partner profile" ON public.profiles;
CREATE POLICY "Users can view own profile and partner profile"
ON public.profiles FOR SELECT
USING (
    id = auth.uid() OR
    id = public.get_my_partner_id()
);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
ON public.profiles FOR INSERT
WITH CHECK (id = auth.uid());

-- Couples Policies
DROP POLICY IF EXISTS "Couples can be viewed by members" ON public.couples;
CREATE POLICY "Couples can be viewed by members"
ON public.couples FOR SELECT
USING (user1_id = auth.uid() OR user2_id = auth.uid());

DROP POLICY IF EXISTS "Couples can be updated by members" ON public.couples;
CREATE POLICY "Couples can be updated by members"
ON public.couples FOR UPDATE
USING (user1_id = auth.uid() OR user2_id = auth.uid());

DROP POLICY IF EXISTS "Couples can be inserted by authenticated users" ON public.couples;
CREATE POLICY "Couples can be inserted by authenticated users"
ON public.couples FOR INSERT
WITH CHECK (user1_id = auth.uid() OR user2_id = auth.uid());

-- Vault Folders Policies
DROP POLICY IF EXISTS "Vault folders viewable by couple members" ON public.vault_folders;
CREATE POLICY "Vault folders viewable by couple members"
ON public.vault_folders FOR SELECT
USING (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Vault folders insertable by couple members" ON public.vault_folders;
CREATE POLICY "Vault folders insertable by couple members"
ON public.vault_folders FOR INSERT
WITH CHECK (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Vault folders modifiable by couple members" ON public.vault_folders;
CREATE POLICY "Vault folders modifiable by couple members"
ON public.vault_folders FOR ALL
USING (public.is_couple_member(couple_id));

-- Vault Items Policies
DROP POLICY IF EXISTS "Public vault items viewable by couple; hidden only by uploader" ON public.vault_items;
DROP POLICY IF EXISTS "Vault items viewable by couple members" ON public.vault_items;
CREATE POLICY "Vault items viewable by couple members"
ON public.vault_items FOR SELECT
USING (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Vault items insertable by couple members" ON public.vault_items;
CREATE POLICY "Vault items insertable by couple members"
ON public.vault_items FOR INSERT
WITH CHECK (
    public.is_couple_member(couple_id) AND
    uploader_id = auth.uid()
);

DROP POLICY IF EXISTS "Vault items editable/deletable by uploader" ON public.vault_items;
DROP POLICY IF EXISTS "Public vault items updatable by couple members" ON public.vault_items;
DROP POLICY IF EXISTS "Vault items updatable by couple members" ON public.vault_items;
CREATE POLICY "Vault items updatable by couple members"
ON public.vault_items FOR UPDATE
USING (public.is_couple_member(couple_id))
WITH CHECK (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Vault items deletable by couple members" ON public.vault_items;
CREATE POLICY "Vault items deletable by couple members"
ON public.vault_items FOR DELETE
USING (public.is_couple_member(couple_id));

-- Mood Entries Policies
DROP POLICY IF EXISTS "Mood entries viewable by couple members" ON public.mood_entries;
CREATE POLICY "Mood entries viewable by couple members"
ON public.mood_entries FOR SELECT
USING (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Mood entries insertable by user" ON public.mood_entries;
CREATE POLICY "Mood entries insertable by user"
ON public.mood_entries FOR INSERT
WITH CHECK (
    public.is_couple_member(couple_id) AND
    user_id = auth.uid()
);

-- Love Tank Entries Policies
DROP POLICY IF EXISTS "Love tank entries viewable by couple members" ON public.love_tank_entries;
CREATE POLICY "Love tank entries viewable by couple members"
ON public.love_tank_entries FOR SELECT
USING (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Love tank entries insertable by user" ON public.love_tank_entries;
CREATE POLICY "Love tank entries insertable by user"
ON public.love_tank_entries FOR INSERT
WITH CHECK (
    public.is_couple_member(couple_id) AND
    user_id = auth.uid()
);

-- Hug Requests Policies
DROP POLICY IF EXISTS "Hug requests viewable by couple members" ON public.hug_requests;
CREATE POLICY "Hug requests viewable by couple members"
ON public.hug_requests FOR SELECT
USING (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Hug requests insertable by user" ON public.hug_requests;
CREATE POLICY "Hug requests insertable by user"
ON public.hug_requests FOR INSERT
WITH CHECK (
    public.is_couple_member(couple_id) AND
    requester_id = auth.uid()
);

DROP POLICY IF EXISTS "Hug requests updatable by couple members" ON public.hug_requests;
CREATE POLICY "Hug requests updatable by couple members"
ON public.hug_requests FOR UPDATE
USING (public.is_couple_member(couple_id));

-- Cool-down Sessions Policies
DROP POLICY IF EXISTS "Cool-down sessions accessible by couple members" ON public.cool_down_sessions;
CREATE POLICY "Cool-down sessions accessible by couple members"
ON public.cool_down_sessions FOR ALL
USING (public.is_couple_member(couple_id));

-- Reconciliation Logs Policies
DROP POLICY IF EXISTS "Reconciliation logs viewable by couple members" ON public.reconciliation_logs;
CREATE POLICY "Reconciliation logs viewable by couple members"
ON public.reconciliation_logs FOR SELECT
USING (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Reconciliation logs insertable by couple members" ON public.reconciliation_logs;
CREATE POLICY "Reconciliation logs insertable by couple members"
ON public.reconciliation_logs FOR INSERT
WITH CHECK (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Reconciliation logs updatable by couple members" ON public.reconciliation_logs;
CREATE POLICY "Reconciliation logs updatable by couple members"
ON public.reconciliation_logs FOR UPDATE
USING (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Reconciliation logs deletable by couple members" ON public.reconciliation_logs;
CREATE POLICY "Reconciliation logs deletable by couple members"
ON public.reconciliation_logs FOR DELETE
USING (public.is_couple_member(couple_id));

-- Date Wheel Policies
DROP POLICY IF EXISTS "Date wheel options accessible by couple members" ON public.date_wheel_options;
CREATE POLICY "Date wheel options accessible by couple members"
ON public.date_wheel_options FOR ALL
USING (public.is_couple_member(couple_id));

-- Time Capsules Policies
DROP POLICY IF EXISTS "Time capsules viewable by couple (content revealed if past reveal date or author)" ON public.time_capsules;
CREATE POLICY "Time capsules viewable by couple (content revealed if past reveal date or author)"
ON public.time_capsules FOR SELECT
USING (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Time capsules insertable by couple members" ON public.time_capsules;
CREATE POLICY "Time capsules insertable by couple members"
ON public.time_capsules FOR INSERT
WITH CHECK (
    public.is_couple_member(couple_id) AND
    creator_id = auth.uid()
);

DROP POLICY IF EXISTS "Time capsules modifiable by creator" ON public.time_capsules;
CREATE POLICY "Time capsules modifiable by creator"
ON public.time_capsules FOR UPDATE
USING (creator_id = auth.uid());

DROP POLICY IF EXISTS "Time capsules deletable by creator" ON public.time_capsules;
CREATE POLICY "Time capsules deletable by creator"
ON public.time_capsules FOR DELETE
USING (creator_id = auth.uid());

-- Bucket List Policies
DROP POLICY IF EXISTS "Bucket list items accessible by couple members" ON public.bucket_list_items;
CREATE POLICY "Bucket list items accessible by couple members"
ON public.bucket_list_items FOR ALL
USING (public.is_couple_member(couple_id));

-- Partner Threads Policies
DROP POLICY IF EXISTS "Partner threads viewable by couple members" ON public.partner_threads;
CREATE POLICY "Partner threads viewable by couple members"
ON public.partner_threads FOR SELECT
USING (public.is_couple_member(couple_id));

DROP POLICY IF EXISTS "Partner threads insertable by couple members" ON public.partner_threads;
CREATE POLICY "Partner threads insertable by couple members"
ON public.partner_threads FOR INSERT
WITH CHECK (
    public.is_couple_member(couple_id) AND
    initiator_id = auth.uid()
);

DROP POLICY IF EXISTS "Partner threads updatable by couple members" ON public.partner_threads;
CREATE POLICY "Partner threads updatable by couple members"
ON public.partner_threads FOR UPDATE
USING (public.is_couple_member(couple_id));

-- ==============================================================================
-- AUTOMATIC PROFILE TRIGGER ON SIGNUP
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    gen_invite TEXT;
    base_name TEXT;
    final_username TEXT;
BEGIN
    gen_invite := upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8));
    base_name := COALESCE(
        NULLIF(trim(NEW.raw_user_meta_data->>'username'), ''),
        NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
        NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''),
        NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
        'pengguna'
    );

    -- Pastikan username unik jika ada nama Google yang sama
    IF EXISTS (SELECT 1 FROM public.profiles WHERE username = base_name) THEN
        final_username := base_name || '_' || lower(substring(gen_invite from 1 for 4));
    ELSE
        final_username := base_name;
    END IF;

    INSERT INTO public.profiles (id, username, invite_code, avatar_url)
    VALUES (
        NEW.id,
        final_username,
        gen_invite,
        COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture')
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- PAIRING FUNCTION
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.pair_with_partner(target_invite_code TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_user_id UUID;
    target_partner_id UUID;
    existing_pair UUID;
    new_couple_id UUID;
BEGIN
    current_user_id := auth.uid();
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Find partner by invite code
    SELECT id INTO target_partner_id
    FROM public.profiles
    WHERE invite_code = upper(trim(target_invite_code));

    IF target_partner_id IS NULL THEN
        RAISE EXCEPTION 'Invalid invite code';
    END IF;

    IF target_partner_id = current_user_id THEN
        RAISE EXCEPTION 'Cannot pair with yourself';
    END IF;

    -- Check if either user is currently paired
    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = current_user_id AND partner_id IS NOT NULL) THEN
        RAISE EXCEPTION 'You are already paired';
    END IF;

    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = target_partner_id AND partner_id IS NOT NULL) THEN
        RAISE EXCEPTION 'Target partner is already paired';
    END IF;

    -- Reuse existing couple record between the same two users if re-pairing
    SELECT id INTO existing_pair
    FROM public.couples
    WHERE (user1_id = current_user_id AND user2_id = target_partner_id)
       OR (user1_id = target_partner_id AND user2_id = current_user_id)
    LIMIT 1;

    IF existing_pair IS NOT NULL THEN
        UPDATE public.couples
        SET unlink_requested_by = NULL, unlink_requested_at = NULL
        WHERE id = existing_pair;

        UPDATE public.profiles SET partner_id = target_partner_id WHERE id = current_user_id;
        UPDATE public.profiles SET partner_id = current_user_id WHERE id = target_partner_id;

        RETURN existing_pair;
    END IF;

    -- Create new couple
    INSERT INTO public.couples (user1_id, user2_id)
    VALUES (current_user_id, target_partner_id)
    RETURNING id INTO new_couple_id;

    -- Update both profiles with partner_id
    UPDATE public.profiles SET partner_id = target_partner_id WHERE id = current_user_id;
    UPDATE public.profiles SET partner_id = current_user_id WHERE id = target_partner_id;

    -- Create default public folder for the couple
    INSERT INTO public.vault_folders (couple_id, name, is_hidden)
    VALUES (new_couple_id, 'Kenangan Kita', FALSE);

    -- Create default date wheel suggestions
    INSERT INTO public.date_wheel_options (couple_id, option_text) VALUES
    (new_couple_id, 'Piknik santai di taman sore hari'),
    (new_couple_id, 'Masak makan malam resep baru berdua'),
    (new_couple_id, 'Movie marathon dengan popcorn'),
    (new_couple_id, 'Jalan-jalan malam sambil beli es krim'),
    (new_couple_id, 'Stargazing & deep talk'),
    (new_couple_id, 'Kencan di coffee shop favorit');

    RETURN new_couple_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_unlink_partner()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_user_id UUID;
    current_partner_id UUID;
    couple_row public.couples%ROWTYPE;
BEGIN
    current_user_id := auth.uid();
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT partner_id INTO current_partner_id
    FROM public.profiles
    WHERE id = current_user_id;

    IF current_partner_id IS NULL THEN
        RAISE EXCEPTION 'Not currently paired';
    END IF;

    SELECT * INTO couple_row
    FROM public.couples
    WHERE (user1_id = current_user_id AND user2_id = current_partner_id)
       OR (user1_id = current_partner_id AND user2_id = current_user_id)
    LIMIT 1;

    IF couple_row.id IS NULL THEN
        RAISE EXCEPTION 'Couple record not found';
    END IF;

    IF couple_row.unlink_requested_by IS NULL OR couple_row.unlink_requested_by = current_user_id THEN
        RAISE EXCEPTION 'Persetujuan pasangan diperlukan untuk memutuskan koneksi';
    END IF;

    UPDATE public.profiles SET partner_id = NULL WHERE id IN (current_user_id, current_partner_id);
    UPDATE public.couples
    SET unlink_requested_by = NULL, unlink_requested_at = NULL
    WHERE id = couple_row.id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.confirm_unlink_partner() TO authenticated;

-- ==============================================================================
-- ENABLE SUPABASE REALTIME REPLICATION (idempotent)
-- ==============================================================================
DO $$
DECLARE
    tbl TEXT;
    realtime_tables TEXT[] := ARRAY[
        'mood_entries',
        'love_tank_entries',
        'partner_threads',
        'hug_requests',
        'cool_down_sessions',
        'reconciliation_logs',
        'couple_stories',
        'couple_posts',
        'vault_items',
        'vault_folders',
        'couple_pledges',
        'pledge_invoices',
        'date_wheel_options',
        'time_capsules',
        'bucket_list_items',
        'couple_preferences',
        'profiles',
        'couples'
    ];
BEGIN
    FOREACH tbl IN ARRAY realtime_tables LOOP
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = tbl
        ) THEN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
        END IF;
    END LOOP;
END $$;

-- ==============================================================================
-- STORAGE BUCKETS & STORAGE POLICIES
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('public_vault', 'public_vault', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('hidden_vault', 'hidden_vault', false)
ON CONFLICT (id) DO NOTHING;

-- Public vault policies: members of the couple can read and insert
DROP POLICY IF EXISTS "Couple members can select public vault objects" ON storage.objects;
CREATE POLICY "Couple members can select public vault objects"
ON storage.objects FOR SELECT
TO authenticated
USING (
    bucket_id = 'public_vault' AND
    public.is_couple_member((storage.foldername(name))[1]::uuid)
);

DROP POLICY IF EXISTS "Couple members can insert public vault objects" ON storage.objects;
CREATE POLICY "Couple members can insert public vault objects"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'public_vault' AND
    public.is_couple_member((storage.foldername(name))[1]::uuid)
);

DROP POLICY IF EXISTS "Couple members can delete public vault objects" ON storage.objects;
CREATE POLICY "Couple members can delete public vault objects"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'public_vault' AND
    public.is_couple_member((storage.foldername(name))[1]::uuid)
);

-- Hidden vault policies: members of the couple can access their vault storage
DROP POLICY IF EXISTS "Couple members can select hidden vault objects" ON storage.objects;
CREATE POLICY "Couple members can select hidden vault objects"
ON storage.objects FOR SELECT
TO authenticated
USING (
    bucket_id = 'hidden_vault' AND
    public.is_couple_member((storage.foldername(name))[1]::uuid)
);

DROP POLICY IF EXISTS "Couple members can insert hidden vault objects" ON storage.objects;
CREATE POLICY "Couple members can insert hidden vault objects"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'hidden_vault' AND
    public.is_couple_member((storage.foldername(name))[1]::uuid)
);

DROP POLICY IF EXISTS "Couple members can delete hidden vault objects" ON storage.objects;
CREATE POLICY "Couple members can delete hidden vault objects"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'hidden_vault' AND
    public.is_couple_member((storage.foldername(name))[1]::uuid)
);

-- ==============================================================================
-- 13. COUPLE STORIES & POSTS (FEED)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.couple_stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    media_url TEXT NOT NULL,
    media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
    caption TEXT,
    reactions JSONB DEFAULT '[]'::jsonb,
    duration INTEGER,
    start_time NUMERIC,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    expires_at TIMESTAMPTZ DEFAULT (timezone('utc'::text, now()) + interval '24 hours') NOT NULL
);

ALTER TABLE public.couple_stories
    ADD COLUMN IF NOT EXISTS duration INTEGER,
    ADD COLUMN IF NOT EXISTS start_time NUMERIC;

ALTER TABLE public.couple_stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Couple members can access stories" ON public.couple_stories;
CREATE POLICY "Couple members can access stories"
ON public.couple_stories FOR ALL
TO authenticated
USING (public.is_couple_member(couple_id))
WITH CHECK (public.is_couple_member(couple_id));

CREATE TABLE IF NOT EXISTS public.couple_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    caption TEXT NOT NULL,
    media_url TEXT,
    likes JSONB DEFAULT '[]'::jsonb,
    comments JSONB DEFAULT '[]'::jsonb,
    moment_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.couple_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Couple members can access posts" ON public.couple_posts;
CREATE POLICY "Couple members can access posts"
ON public.couple_posts FOR ALL
TO authenticated
USING (public.is_couple_member(couple_id))
WITH CHECK (public.is_couple_member(couple_id));

-- 15. COUPLE PLEDGES TABLE (Janji & Batasan)
CREATE TABLE IF NOT EXISTS public.couple_pledges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    created_by_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    pledge_text TEXT NOT NULL,
    penalty_description TEXT NOT NULL,
    penalty_amount NUMERIC,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    delete_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    delete_requested_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.couple_pledges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Couple members can access pledges" ON public.couple_pledges;
CREATE POLICY "Couple members can access pledges"
ON public.couple_pledges FOR ALL
TO authenticated
USING (public.is_couple_member(couple_id))
WITH CHECK (public.is_couple_member(couple_id));

-- 16. PLEDGE INVOICES TABLE (Tagihan Denda Pelanggaran)
CREATE TABLE IF NOT EXISTS public.pledge_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    pledge_id UUID NOT NULL REFERENCES public.couple_pledges(id) ON DELETE CASCADE,
    pledge_text TEXT NOT NULL,
    issuer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount NUMERIC NOT NULL,
    paid_amount NUMERIC DEFAULT 0,
    note TEXT,
    status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'claimed', 'paid')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    paid_at TIMESTAMPTZ
);

ALTER TABLE public.pledge_invoices
    ADD COLUMN IF NOT EXISTS paid_amount NUMERIC DEFAULT 0;

ALTER TABLE public.pledge_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Couple members can access pledge invoices" ON public.pledge_invoices;
CREATE POLICY "Couple members can access pledge invoices"
ON public.pledge_invoices FOR ALL
TO authenticated
USING (public.is_couple_member(couple_id))
WITH CHECK (public.is_couple_member(couple_id));

-- 17. COUPLE PREFERENCES TABLE (Catatan Sikap & Harapan Berdua)
CREATE TABLE IF NOT EXISTS public.couple_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category TEXT NOT NULL DEFAULT 'personal' CHECK (category IN ('personal', 'partner')),
    type TEXT NOT NULL CHECK (type IN ('like', 'dislike')),
    text TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.couple_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Couple members can access preferences" ON public.couple_preferences;
CREATE POLICY "Couple members can access preferences"
ON public.couple_preferences FOR ALL
TO authenticated
USING (public.is_couple_member(couple_id))
WITH CHECK (public.is_couple_member(couple_id));

-- 18. PARTNER NOTES TABLE (Catatan Bebas / Notepad tentang Pasangan)
CREATE TABLE IF NOT EXISTS public.partner_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_user_partner_note UNIQUE (couple_id, user_id)
);

ALTER TABLE public.partner_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access their own partner note" ON public.partner_notes;
CREATE POLICY "Users can access their own partner note"
ON public.partner_notes FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 19. PUSH SUBSCRIPTIONS TABLE (Notifikasi HP / Web Push)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    couple_id UUID REFERENCES public.couples(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Push subscriptions viewable by owner or couple member" ON public.push_subscriptions;
CREATE POLICY "Push subscriptions viewable by owner or couple member"
ON public.push_subscriptions FOR SELECT
TO authenticated
USING (
    user_id = auth.uid() OR
    (couple_id IS NOT NULL AND public.is_couple_member(couple_id))
);

DROP POLICY IF EXISTS "Push subscriptions insertable by owner" ON public.push_subscriptions;
CREATE POLICY "Push subscriptions insertable by owner"
ON public.push_subscriptions FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Push subscriptions updatable by owner" ON public.push_subscriptions;
CREATE POLICY "Push subscriptions updatable by owner"
ON public.push_subscriptions FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Push subscriptions deletable by owner" ON public.push_subscriptions;
CREATE POLICY "Push subscriptions deletable by owner"
ON public.push_subscriptions FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- ==============================================================================
-- TABLE, SEQUENCE, & FUNCTION GRANTS FOR SUPABASE ROLES (wajib agar tidak permission denied)
-- ==============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT EXECUTE ON FUNCTIONS TO authenticated;

-- ==============================================================================
-- BACKFILL PROFILES UNTUK USER AUTH YANG SUDAH ADA
-- ==============================================================================
INSERT INTO public.profiles (id, username, invite_code, avatar_url)
SELECT
    u.id,
    COALESCE(
        NULLIF(trim(u.raw_user_meta_data->>'username'), ''),
        NULLIF(trim(u.raw_user_meta_data->>'full_name'), ''),
        NULLIF(trim(u.raw_user_meta_data->>'name'), ''),
        NULLIF(split_part(COALESCE(u.email, ''), '@', 1), ''),
        'pengguna'
    ) || '_' || lower(substring(replace(u.id::text, '-', '') from 1 for 4)),
    upper(substring(replace(u.id::text, '-', '') from 1 for 8)),
    COALESCE(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture')
FROM auth.users u
ON CONFLICT (id) DO NOTHING;






