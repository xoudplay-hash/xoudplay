export const frameOverlayByToken: Record<string, string> = {
  "frame-anime-naruto-kurama": "/frames/naruto-kurama-avatar.gif",
  "frame-anime-kakashi-raikiri": "/frames/kakashi-raikiri-profile.gif",
  "frame-anime-gaara-iron-sand": "/frames/gaara-iron-sand-profile.gif",
  "frame-anime-sasuke-rinnegan": "/frames/sasuke-rinnegan-avatar.gif",
  "frame-anime-minato-yellow-flash": "/frames/minato-yellow-flash-profile.gif",
  "frame-anime-itachi-akatsuki": "/frames/itachi-akatsuki-profile.gif",
  "frame-anime-madara-susanoo": "/frames/madara-susanoo-profile.gif",
};

export const coverFrameOverlayByToken: Record<string, string> = {
  "frame-anime-naruto-kurama": "/frames/naruto-kurama-cover.gif",
  "frame-anime-kakashi-raikiri": "/frames/kakashi-raikiri-cover.gif",
  "frame-anime-gaara-iron-sand": "/frames/gaara-iron-sand-cover.gif",
  "frame-anime-sasuke-rinnegan": "/frames/sasuke-rinnegan-cover.gif",
  "frame-anime-minato-yellow-flash": "/frames/minato-yellow-flash-cover.gif",
  "frame-anime-itachi-akatsuki": "/frames/itachi-akatsuki-cover.gif",
  "frame-anime-madara-susanoo": "/frames/madara-susanoo-cover.gif",
};

export function getFrameOverlay(cssToken?: string | null) {
  return cssToken ? frameOverlayByToken[cssToken] : undefined;
}

export function getCoverFrameOverlay(cssToken?: string | null) {
  return cssToken ? coverFrameOverlayByToken[cssToken] : undefined;
}
