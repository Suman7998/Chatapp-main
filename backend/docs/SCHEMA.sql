-- =============================================================================
-- GRAVITY PLATFORM — RELATIONAL SCHEMA DOCUMENTATION
-- This schema represents the logical data structure implemented in MongoDB.
-- Re-created for academic documentation and architectural verification.
-- =============================================================================

-- 1. PROFILES / USERS
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    avatar_url TEXT,
    role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    is_online BOOLEAN DEFAULT false,
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT now(),
    bio TEXT,
    reputation_score INTEGER DEFAULT 0,
    xp_points INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. ROOMS (Group & Direct)
CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    is_private BOOLEAN DEFAULT false,
    is_group BOOLEAN DEFAULT true,
    invite_code TEXT UNIQUE,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. ROOM MEMBERS (Many-to-Many)
CREATE TABLE room_members (
    room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    PRIMARY KEY (room_id, user_id)
);

-- 4. MESSAGES
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES profiles(id),
    content TEXT NOT NULL,
    message_type TEXT DEFAULT 'text',
    file_url TEXT,
    reply_to UUID REFERENCES messages(id),
    is_deleted BOOLEAN DEFAULT false,
    self_destruct_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. CALL LOGS
CREATE TABLE calls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID REFERENCES rooms(id),
    caller_id UUID REFERENCES profiles(id),
    receiver_id UUID REFERENCES profiles(id), -- Null for group calls
    call_type TEXT CHECK (call_type IN ('audio', 'video')),
    status TEXT CHECK (status IN ('missed', 'accepted', 'rejected', 'ended')),
    duration INTEGER DEFAULT 0, -- seconds
    started_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 6. FRIENDSHIPS
CREATE TABLE friendships (
    user_id_1 UUID REFERENCES profiles(id),
    user_id_2 UUID REFERENCES profiles(id),
    status TEXT DEFAULT 'friends',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    PRIMARY KEY (user_id_1, user_id_2)
);

-- 7. ACHIEVEMENTS
CREATE TABLE achievements (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
