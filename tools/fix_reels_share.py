from pathlib import Path
path = Path('/home/ubuntu/kobbibox/client/src/pages/ReelsPage.tsx')
s = path.read_text()
s = s.replace('const upload = trpc.posts.uploadMedia.useMutation(); const create = trpc.posts.create.useMutation({', 'const upload = trpc.posts.uploadMedia.useMutation(); const repost = trpc.posts.repost.useMutation({ onSuccess: () => { toast.success("Reel compartilhado no seu perfil."); utils.posts.list.invalidate(); }, onError: error => toast.error(error.message) }); const create = trpc.posts.create.useMutation({', 1)
s = s.replace('<button><Repeat2 size={20} /> Compartilhar</button>', '<button onClick={() => isAuthenticated ? repost.mutate({ postId: reel.id }) : startLogin()}><Repeat2 size={20} /> Compartilhar</button>', 1)
path.write_text(s)
