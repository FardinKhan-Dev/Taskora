import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(...inputs));
}

export function hasValidAvatar(avatar?: string | null): avatar is string {
  return Boolean(
    avatar &&
      avatar !== "profile.png" &&
      (avatar.startsWith("http://") ||
        avatar.startsWith("https://") ||
        avatar.startsWith("data:") ||
        avatar.startsWith("/")),
  );
}

export function getAvatarUrl(avatar?: string | null, name = "User"): string {
  if (hasValidAvatar(avatar)) {
    return avatar;
  }
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=ecf3ff&color=465fff&size=128&rounded=true`;
}
