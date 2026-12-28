from pathlib import Path
path = Path('/home/ubuntu/kobbibox/client/src/pages/Feed.tsx')
s = path.read_text()
needle = '  const selectMedia = (file?: File) => {'
insert = '''  const reactionTimer = useRef<number | null>(null); const reactionHold = useRef(false);
  const startReactionHold = (postId: number) => { if (!isAuthenticated) return; reactionHold.current = false; reactionTimer.current = window.setTimeout(() => { reactionHold.current = true; setReactionPost(postId); }, 450); };
  const cancelReactionHold = () => { if (reactionTimer.current !== null) { window.clearTimeout(reactionTimer.current); reactionTimer.current = null; } };
'''
if needle not in s:
    raise SystemExit('selectMedia anchor not found')
s = s.replace(needle, insert + needle, 1)
old = '''<div className="reaction-action"><button className={post.likedByViewer ? "liked" : ""} onClick={() => isAuthenticated ? likeMutation.mutate({ postId: post.id }) : startLogin()}><Heart size={17} fill={post.likedByViewer ? "currentColor" : "none"} /> Curtir</button><div className="reaction-picker">{reactions.map(reaction => <button key={reaction.key} title={reaction.label} onClick={() => isAuthenticated ? reactMutation.mutate({ postId: post.id, reaction: reaction.key }) : startLogin()}>{reaction.emoji}</button>)}</div></div>'''
new = '''<div className="reaction-action"><button className={post.likedByViewer ? "liked" : ""} onPointerDown={() => startReactionHold(post.id)} onPointerUp={cancelReactionHold} onPointerLeave={cancelReactionHold} onContextMenu={event => event.preventDefault()} onClick={() => { if (reactionHold.current) { reactionHold.current = false; return; } if (isAuthenticated) likeMutation.mutate({ postId: post.id }); else startLogin(); }}><Heart size={17} fill={post.likedByViewer ? "currentColor" : "none"} /> Curtir</button>{reactionPost === post.id && <div className="reaction-picker" role="menu" aria-label="Escolha uma reação">{reactions.map(reaction => <button key={reaction.key} title={reaction.label} onClick={() => isAuthenticated ? reactMutation.mutate({ postId: post.id, reaction: reaction.key }) : startLogin()}>{reaction.emoji}</button>)}</div>}</div>'''
if old not in s:
    raise SystemExit('reaction block not found')
path.write_text(s.replace(old, new, 1))
