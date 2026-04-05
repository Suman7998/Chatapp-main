require("dotenv").config();
const supabase = require("../config/supabase");
const dns      = require("dns");

if (dns.setDefaultResultOrder) dns.setDefaultResultOrder("ipv4first");
try { dns.setServers(["8.8.8.8", "8.8.4.4"]); } catch (_) {}

const seed = async () => {
  console.log("🌱 Seeding Supabase database (profiles + Supabase Auth)...\n");

  const users = [
    { email: "admin@gmail.com", password: "Admin123!", username: "Admin", role: "admin" },
    { email: "suman@gmail.com", password: "Suman123!", username: "suman", role: "user" },
  ];

  const ids = {};

  for (const u of users) {
    // Check if profile already exists
    const { data: existing } = await supabase.from("profiles").select("id").eq("email", u.email).maybeSingle();
    if (existing) {
      ids[u.email] = existing.id;
      console.log(`ℹ️  ${u.email} already exists`);
      continue;
    }

    // Check if Supabase Auth user exists
    const { data: authList } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    const existingAuth = authList?.users?.find((x) => x.email === u.email);

    let authUserId;
    if (existingAuth) {
      authUserId = existingAuth.id;
    } else {
      // Create in Supabase Auth (email_confirm:true → no verification needed for seed users)
      const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
        email:         u.email,
        password:      u.password,
        email_confirm: true,               // seed users skip email verification
        user_metadata: { username: u.username },
      });
      if (authErr) { console.error(`❌ Auth error for ${u.email}:`, authErr.message); continue; }
      authUserId = authData.user.id;
    }

    // Insert profile
    const { error: profileErr } = await supabase.from("profiles").insert({
      id:        authUserId,
      username:  u.username,
      email:     u.email,
      avatar:    `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`,
      role:      u.role,
      is_online: false,
    });

    if (profileErr) { console.error(`❌ Profile error for ${u.email}:`, profileErr.message); continue; }

    ids[u.email] = authUserId;
    console.log(`✅ Created: ${u.email}  (role: ${u.role})`);
  }

  // Seed General Chat room
  const userId = ids["suman@gmail.com"] || ids["admin@gmail.com"];
  if (userId) {
    const { data: existingRoom } = await supabase.from("rooms").select("id").eq("name", "General Chat").maybeSingle();
    if (!existingRoom) {
      const { data: room, error: roomErr } = await supabase.from("rooms").insert({
        name:        "General Chat",
        description: "Welcome to the main chat room!",
        is_private:  false,
        is_group:    true,
        created_by:  userId,
      }).select().single();

      if (!roomErr && room) {
        const memberInserts = Object.values(ids).filter(Boolean).map((uid) => ({ room_id: room.id, user_id: uid }));
        await supabase.from("room_members").insert(memberInserts);
        console.log("✅ Default room created: General Chat");
      }
    } else {
      console.log("ℹ️  Default room already exists");
    }
  }

  console.log("\n🚀 Seeding complete!");
  console.log("   admin@gmail.com  /  Admin123!");
  console.log("   suman@gmail.com  /  Suman123!");
  process.exit(0);
};

seed().catch((err) => { console.error("❌ Seed error:", err.message); process.exit(1); });
