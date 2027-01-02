import { publicAsset } from "@/lib/publicAsset";

export const frameOverlayByToken: Record<string, string> = {
  "frame-anime-naruto-kurama": publicAsset("/frames/naruto-kurama-avatar.gif"),
  "frame-anime-kakashi-raikiri": publicAsset("/frames/kakashi-raikiri-profile.gif"),
  "frame-anime-gaara-iron-sand": publicAsset("/frames/gaara-iron-sand-profile.gif"),
  "frame-anime-sasuke-rinnegan": publicAsset("/frames/sasuke-rinnegan-avatar.gif"),
  "frame-anime-minato-yellow-flash": publicAsset("/frames/minato-yellow-flash-profile.gif"),
  "frame-anime-itachi-akatsuki": publicAsset("/frames/itachi-akatsuki-profile.gif"),
  "frame-anime-madara-susanoo": publicAsset("/frames/madara-susanoo-profile.gif"),
  "frame-ranger-red-ruby": publicAsset("/frames/ranger-red-avatar.gif"),
  "frame-ranger-blue-triceratops": publicAsset("/frames/ranger-blue-avatar.gif"),
  "frame-ranger-white-tiger": publicAsset("/frames/ranger-white-avatar.gif"),
};

export function getFrameOverlay(cssToken?: string | null) {
  return cssToken ? frameOverlayByToken[cssToken] : undefined;
}
