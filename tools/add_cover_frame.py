from pathlib import Path
path = Path('/home/ubuntu/kobbibox/client/src/pages/ProfilePage.tsx')
s = path.read_text()
old = '<section className="profile-cover" style={profile.coverUrl ? { backgroundImage: `url(${profile.coverUrl})` } : undefined}><div className="profile-cover-grid" /></section>'
new = '<section className={`profile-cover ${equipped?.cssToken ?? "frame-default"}`} style={profile.coverUrl ? { backgroundImage: `url(${profile.coverUrl})` } : undefined}><div className="profile-cover-grid" /><div className="profile-cover-aura" /></section>'
if old not in s:
    raise SystemExit('profile cover block not found')
path.write_text(s.replace(old, new, 1))
