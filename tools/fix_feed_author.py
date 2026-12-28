from pathlib import Path
path = Path('/home/ubuntu/kobbibox/client/src/pages/Feed.tsx')
s = path.read_text()
old = '''<Link href={`/profile/${post.username ?? "kobbiplayer"}`} className="avatar avatar-medium">{post.avatarUrl ? <img src={post.avatarUrl} alt="" /> : (post.authorName ?? "K").slice(0, 1).toUpperCase()}</Link><div><strong>{post.authorName ?? "Membro Kobbibox"}{post.sellerVerified && <span className="kobbi-verified-badge post-badge"><Check size={9} strokeWidth={3} /></span>}</strong><span>@{post.username ?? "kobbiplayer"} · {relativeTime(post.createdAt)}</span></div>'''
new = '''<Link href={`/profile/${post.username ?? "kobbiplayer"}`} className="avatar avatar-medium">{post.avatarUrl ? <img src={post.avatarUrl} alt={`Avatar de ${post.authorName ?? "membro"}`} /> : (post.authorName ?? "K").slice(0, 1).toUpperCase()}</Link><Link href={`/profile/${post.username ?? "kobbiplayer"}`} className="post-author-copy"><strong>{post.authorName ?? "Membro Kobbibox"}{post.sellerVerified && <span className="kobbi-verified-badge post-badge"><Check size={9} strokeWidth={3} /></span>}</strong><span>@{post.username ?? "kobbiplayer"} · {relativeTime(post.createdAt)}</span></Link>'''
if old not in s:
    raise SystemExit('author block not found')
path.write_text(s.replace(old, new, 1))
