/**
 * Site —— /talk 社区的唯一 Durable Object（SQLite）。
 *
 * 免费计划注意：
 *  - 只用 1 个 DO 实例，避免多实例计费与冷启动
 *  - 常用查询都带主键或索引；列表一律 LIMIT
 *  - 不存大字段：头像在 KV，这里只存 key
 *
 * 所有写操作都通过 POST /rpc { op, ... } 进来，读操作走 GET /rpc?...。
 */

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const clampInt = (v, d, lo, hi) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.trunc(n))) : d;
};
const str = (v, max) => String(v == null ? "" : v).slice(0, max);

export class Site {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sql = state.storage.sql;
    this.ready = false;
  }

  async ensure() {
    if (this.ready) return;
    const sql = this.sql;
    sql.exec(`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      email_norm TEXT NOT NULL,
      nickname TEXT NOT NULL,
      salt TEXT NOT NULL,
      hash TEXT NOT NULL,
      iter INTEGER NOT NULL,
      created INTEGER NOT NULL,
      avatar_key TEXT,
      bio TEXT,
      token_epoch INTEGER NOT NULL DEFAULT 0,
      posts INTEGER NOT NULL DEFAULT 0
    )`);
    sql.exec(`CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (email_norm)`);
    sql.exec(`CREATE UNIQUE INDEX IF NOT EXISTS users_nick_lower ON users (nickname)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      digest TEXT NOT NULL,
      created INTEGER NOT NULL,
      expires INTEGER NOT NULL,
      epoch INTEGER NOT NULL,
      ua TEXT
    )`);
    sql.exec(`CREATE INDEX IF NOT EXISTS tokens_user ON tokens (user_id)`);
    sql.exec(`CREATE INDEX IF NOT EXISTS tokens_digest ON tokens (digest)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS codes (
      email_norm TEXT NOT NULL,
      purpose TEXT NOT NULL,
      digest TEXT NOT NULL,
      created INTEGER NOT NULL,
      expires INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      enc TEXT,
      iv TEXT,
      sent INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (email_norm, purpose)
    )`);
    sql.exec(`CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      body TEXT NOT NULL,
      created INTEGER NOT NULL,
      likes INTEGER NOT NULL DEFAULT 0,
      comments INTEGER NOT NULL DEFAULT 0
    )`);
    sql.exec(`CREATE INDEX IF NOT EXISTS posts_created ON posts (created DESC)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      body TEXT NOT NULL,
      created INTEGER NOT NULL
    )`);
    sql.exec(`CREATE INDEX IF NOT EXISTS comments_post ON comments (post_id, created)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS likes (
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created INTEGER NOT NULL,
      PRIMARY KEY (post_id, user_id)
    )`);
    sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
    // 老库补列：ALTER 失败说明列已存在，忽略
    for (const [col, type] of [["enc", "TEXT"], ["iv", "TEXT"], ["sent", "INTEGER NOT NULL DEFAULT 0"]]) {
      try { this.sql.exec(`ALTER TABLE codes ADD COLUMN ${col} ${type}`); } catch {}
    }
    this.ready = true;
  }

  /* ---------------- 内部工具 ---------------- */

  bumpEpoch(userId) {
    this.sql.exec("UPDATE users SET token_epoch = token_epoch + 1 WHERE id = ?", userId);
    return this.userRow(userId);
  }

  userRow(id) {
    const rows = this.sql.exec("SELECT * FROM users WHERE id = ?", id).toArray();
    return rows[0] || null;
  }

  publicUser(u) {
    if (!u) return null;
    return {
      id: u.id,
      nickname: u.nickname,
      created: u.created,
      avatar: u.avatar_key ? `/av/${u.id}` : null,
      bio: u.bio || "",
      posts: u.posts,
    };
  }

  /** 默认头像：昵称首字符 + 稳定色相 */
  fallbackAvatar(nickname) {
    const ch = Array.from(String(nickname || "?"))[0] || "?";
    let h = 0;
    for (const c of String(nickname || "")) h = (h * 31 + c.codePointAt(0)) % 360;
    return { ch, hue: h };
  }

  /* ---------------- 账号 ---------------- */

  createUser({ id, email, emailNorm, nickname, salt, hash, iter, created }) {
    if (this.userRow(id)) return json({ error: "用户已存在" }, 409);
    const dupEmail = this.sql.exec("SELECT id FROM users WHERE email_norm = ?", emailNorm).toArray()[0];
    if (dupEmail) return json({ error: "该邮箱已注册" }, 409);
    const dupNick = this.sql.exec("SELECT id FROM users WHERE nickname = ?", nickname).toArray()[0];
    if (dupNick) return json({ error: "昵称已被占用" }, 409);
    this.sql.exec(
      "INSERT INTO users (id, email, email_norm, nickname, salt, hash, iter, created) VALUES (?,?,?,?,?,?,?,?)",
      id, email, emailNorm, nickname, salt, hash, iter, created,
    );
    return json({ ok: true, user: this.publicUser(this.userRow(id)) });
  }

  userByEmail(emailNorm) {
    const u = this.sql.exec("SELECT * FROM users WHERE email_norm = ?", emailNorm).toArray()[0];
    return json(u ? { ok: true, user: u } : { ok: false });
  }

  userById(id) {
    const u = this.userRow(id);
    return json(u ? { ok: true, user: u } : { ok: false });
  }

  updateNickname({ userId, nickname }) {
    const taken = this.sql.exec("SELECT id FROM users WHERE nickname = ? AND id <> ?", nickname, userId).toArray()[0];
    if (taken) return json({ error: "昵称已被占用" }, 409);
    this.sql.exec("UPDATE users SET nickname = ? WHERE id = ?", nickname, userId);
    // 昵称变了，所有会话作废（客户端需重新登录或用刷新令牌换新）
    this.bumpEpoch(userId);
    return json({ ok: true, user: this.publicUser(this.userRow(userId)) });
  }

  updatePassword({ userId, salt, hash, iter }) {
    this.sql.exec("UPDATE users SET salt = ?, hash = ?, iter = ? WHERE id = ?", salt, hash, iter, userId);
    this.bumpEpoch(userId); // 改密即吊销全部旧 token
    this.sql.exec("DELETE FROM tokens WHERE user_id = ?", userId);
    return json({ ok: true });
  }

  updateProfile({ userId, bio }) {
    this.sql.exec("UPDATE users SET bio = ? WHERE id = ?", bio, userId);
    return json({ ok: true, user: this.publicUser(this.userRow(userId)) });
  }

  setAvatar({ userId, key }) {
    this.sql.exec("UPDATE users SET avatar_key = ? WHERE id = ?", key, userId);
    return json({ ok: true, user: this.publicUser(this.userRow(userId)) });
  }

  /* ---------------- 发信端心跳 ---------------- */

  putHeartbeat({ ts }) {
    this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('bridge_hb', ?)", String(ts));
    return json({ ok: true, at: ts });
  }

  getHeartbeat() {
    const row = this.sql.exec("SELECT v FROM meta WHERE k = 'bridge_hb'").toArray()[0];
    return json({ ok: true, at: row ? Number(row.v) : 0 });
  }

  clearHeartbeat() {
    this.sql.exec("DELETE FROM meta WHERE k = 'bridge_hb'");
    return json({ ok: true });
  }

  /* ---------------- 验证码 ---------------- */

  putCode({ emailNorm, purpose, digest, created, expires, enc, iv }) {
    const prev = this.sql.exec("SELECT created FROM codes WHERE email_norm = ? AND purpose = ?", emailNorm, purpose).toArray()[0];
    if (prev && created - prev.created < 55000) return json({ error: "发送太频繁，稍后再试" }, 429);
    this.sql.exec(
      "INSERT OR REPLACE INTO codes (email_norm, purpose, digest, created, expires, attempts, enc, iv, sent) VALUES (?,?,?,?,?,0,?,?,0)",
      emailNorm, purpose, digest, created, expires, enc || null, iv || null,
    );
    return json({ ok: true });
  }

  /** 待发验证码（只给桥接进程；码是密文，需 API_SECRET 才能解） */
  listPendingCodes({ limit }) {
    const now = Date.now();
    this.sql.exec("DELETE FROM codes WHERE expires < ?", now - 86400000);
    const rows = this.sql
      .exec("SELECT email_norm, purpose, enc, iv, created, expires FROM codes WHERE sent = 0 AND enc IS NOT NULL AND expires > ? ORDER BY created ASC LIMIT ?", now, limit)
      .toArray();
    return json({ ok: true, items: rows });
  }

  /** 标记已发（避免桥接进程重复发送） */
  markCodeSent({ emailNorm, purpose }) {
    this.sql.exec("UPDATE codes SET sent = 1 WHERE email_norm = ? AND purpose = ?", emailNorm, purpose);
    return json({ ok: true });
  }

  takeCode({ emailNorm, purpose, digest, now }) {
    const row = this.sql.exec("SELECT * FROM codes WHERE email_norm = ? AND purpose = ?", emailNorm, purpose).toArray()[0];
    if (!row) return json({ error: "验证码不存在或已过期" }, 400);
    if (row.attempts >= 5) return json({ error: "尝试次数过多，请重新获取" }, 429);
    if (row.expires < now) {
      this.sql.exec("DELETE FROM codes WHERE email_norm = ? AND purpose = ?", emailNorm, purpose);
      return json({ error: "验证码已过期" }, 400);
    }
    if (row.digest !== digest) {
      this.sql.exec("UPDATE codes SET attempts = attempts + 1 WHERE email_norm = ? AND purpose = ?", emailNorm, purpose);
      return json({ error: "验证码不正确" }, 400);
    }
    this.sql.exec("DELETE FROM codes WHERE email_norm = ? AND purpose = ?", emailNorm, purpose);
    return json({ ok: true });
  }

  /* ---------------- token ---------------- */

  putToken({ id, userId, digest, created, expires, epoch, ua }) {
    // 顺手清掉该用户已过期的 token，控制表大小
    this.sql.exec("DELETE FROM tokens WHERE user_id = ? AND expires < ?", userId, created);
    this.sql.exec(
      "INSERT INTO tokens (id, user_id, digest, created, expires, epoch, ua) VALUES (?,?,?,?,?,?,?)",
      id, userId, digest, created, expires, epoch, ua,
    );
    return json({ ok: true });
  }

  resolveToken({ digest, now }) {
    const t = this.sql.exec("SELECT * FROM tokens WHERE digest = ?", digest).toArray()[0];
    if (!t) return json({ ok: false, reason: "missing" });
    if (t.expires < now) {
      this.sql.exec("DELETE FROM tokens WHERE id = ?", t.id);
      return json({ ok: false, reason: "expired" });
    }
    const u = this.userRow(t.user_id);
    if (!u) return json({ ok: false, reason: "no-user" });
    if (Number(u.token_epoch) !== Number(t.epoch)) return json({ ok: false, reason: "stale" });
    return json({ ok: true, user: this.publicUser(u), tokenId: t.id, expires: t.expires });
  }

  revokeToken({ tokenId }) {
    this.sql.exec("DELETE FROM tokens WHERE id = ?", tokenId);
    return json({ ok: true });
  }

  tokenStats({ userId }) {
    const rows = this.sql.exec("SELECT COUNT(*) AS n FROM tokens WHERE user_id = ?", userId).toArray();
    return json({ ok: true, active: rows[0] ? rows[0].n : 0 });
  }

  /* ---------------- 帖子 / 评论 / 点赞 ---------------- */

  createPost({ id, userId, body, created }) {
    const recent = this.sql.exec("SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND created > ?", userId, created - 3600000).toArray()[0];
    if (recent && recent.n >= 8) return json({ error: "发帖太频繁，一小时后再试" }, 429);
    this.sql.exec("INSERT INTO posts (id, user_id, body, created) VALUES (?,?,?,?)", id, userId, body, created);
    this.sql.exec("UPDATE users SET posts = posts + 1 WHERE id = ?", userId);
    return json({ ok: true, id });
  }

  listPosts({ limit, before, viewerId }) {
    const rows = before
      ? this.sql.exec("SELECT * FROM posts WHERE created < ? ORDER BY created DESC LIMIT ?", before, limit).toArray()
      : this.sql.exec("SELECT * FROM posts ORDER BY created DESC LIMIT ?", limit).toArray();
    const out = [];
    for (const p of rows) {
      const u = this.userRow(p.user_id);
      const liked = viewerId
        ? this.sql.exec("SELECT 1 AS x FROM likes WHERE post_id = ? AND user_id = ?", p.id, viewerId).toArray().length > 0
        : false;
      out.push({
        id: p.id,
        body: p.body,
        created: p.created,
        likes: p.likes,
        comments: p.comments,
        liked,
        author: this.publicUser(u),
      });
    }
    return json({ ok: true, posts: out, next: rows.length === limit ? rows[rows.length - 1].created : null });
  }

  toggleLike({ postId, userId, now }) {
    const post = this.sql.exec("SELECT id FROM posts WHERE id = ?", postId).toArray()[0];
    if (!post) return json({ error: "帖子不存在" }, 404);
    const has = this.sql.exec("SELECT 1 AS x FROM likes WHERE post_id = ? AND user_id = ?", postId, userId).toArray()[0];
    if (has) {
      this.sql.exec("DELETE FROM likes WHERE post_id = ? AND user_id = ?", postId, userId);
      this.sql.exec("UPDATE posts SET likes = CASE WHEN likes > 0 THEN likes - 1 ELSE 0 END WHERE id = ?", postId);
      return json({ ok: true, liked: false });
    }
    this.sql.exec("INSERT INTO likes (post_id, user_id, created) VALUES (?,?,?)", postId, userId, now);
    this.sql.exec("UPDATE posts SET likes = likes + 1 WHERE id = ?", postId);
    return json({ ok: true, liked: true });
  }

  addComment({ id, postId, userId, body, created }) {
    const post = this.sql.exec("SELECT id FROM posts WHERE id = ?", postId).toArray()[0];
    if (!post) return json({ error: "帖子不存在" }, 404);
    const recent = this.sql.exec("SELECT COUNT(*) AS n FROM comments WHERE user_id = ? AND created > ?", userId, created - 3600000).toArray()[0];
    if (recent && recent.n >= 30) return json({ error: "评论太频繁" }, 429);
    this.sql.exec("INSERT INTO comments (id, post_id, user_id, body, created) VALUES (?,?,?,?,?)", id, postId, userId, body, created);
    this.sql.exec("UPDATE posts SET comments = comments + 1 WHERE id = ?", postId);
    return json({ ok: true, id });
  }

  listComments({ postId, limit }) {
    const rows = this.sql.exec("SELECT * FROM comments WHERE post_id = ? ORDER BY created ASC LIMIT ?", postId, limit).toArray();
    return json({
      ok: true,
      comments: rows.map((c) => ({
        id: c.id, body: c.body, created: c.created, author: this.publicUser(this.userRow(c.user_id)),
      })),
    });
  }

  userProfile({ id }) {
    const u = this.userRow(id);
    if (!u) return json({ error: "用户不存在" }, 404);
    const posts = this.sql.exec("SELECT id, body, created, likes, comments FROM posts WHERE user_id = ? ORDER BY created DESC LIMIT 20", id).toArray();
    return json({ ok: true, user: this.publicUser(u), posts });
  }

  async fetch(request) {
    await this.ensure();
    const url = new URL(request.url);
    const op = url.pathname.replace(/^\//, "");
    let body = {};
    if (request.method === "POST") {
      body = await request.json().catch(() => ({}));
    }
    const now = Date.now();
    const q = Object.fromEntries(url.searchParams.entries());

    switch (op) {
      /* 账号 */
      case "user/create": return this.createUser(body);
      case "user/by-email": return this.userByEmail(q.email || "");
      case "user/by-id": return this.userById(q.id || "");
      case "user/nickname": return this.updateNickname(body);
      case "user/password": return this.updatePassword(body);
      case "user/profile": return this.updateProfile(body);
      case "user/avatar": return this.setAvatar(body);
      /* 验证码 */
      case "code/put": return this.putCode(body);
      case "code/take": return this.takeCode({ ...body, now });
      case "code/pending": return this.listPendingCodes({ limit: clampInt(q.limit, 10, 1, 50) });
      case "hb/put": return this.putHeartbeat({ ts: body.ts || now });
      case "hb/get": return this.getHeartbeat();
      case "hb/clear": return this.clearHeartbeat();
      case "code/sent": return this.markCodeSent(body);
      /* token */
      case "token/put": return this.putToken(body);
      case "token/resolve": return this.resolveToken({ digest: q.digest || "", now });
      case "token/revoke": {
        const t = this.sql.exec("SELECT * FROM tokens WHERE digest = ?", body.digest || "").toArray()[0];
        if (t) this.sql.exec("DELETE FROM tokens WHERE id = ?", t.id);
        return json({ ok: true });
      }
      case "token/stats": return this.tokenStats({ userId: q.userId || "" });
      /* 帖子 */
      case "post/create": return this.createPost({ ...body, now });
      case "post/list": return this.listPosts({ limit: clampInt(q.limit, 20, 1, 50), before: q.before ? Number(q.before) : null, viewerId: q.viewer || "" });
      case "post/like": return this.toggleLike({ ...body, now });
      case "comment/create": return this.addComment({ ...body, now });
      case "comment/list": return this.listComments({ postId: q.postId || "", limit: clampInt(q.limit, 50, 1, 100) });
      /* 用户主页 */
      case "profile": return this.userProfile({ id: q.id || "" });
      default:
        return json({ error: "unknown op" }, 404);
    }
  }
}
