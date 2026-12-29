import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { AvatarGroupProps } from "./AvatarGroupProps";
import type { AvatarGroupTheme } from "./AvatarGroupTheme";
import { DirectionClassMapper } from "../theme/layout";
import { MarginClassMapper } from "../theme/size";
import { AVATAR_GROUP_CATEGORIES } from "./AvatarGroupCategories";
import { avatarGroupDefaults } from "./avatarGroupDefaults";

// Avatars that overlap by a quarter, each ringed in the surface color. It sets their default size.
export const defaultAvatarGroupTheme = new ComponentTheme<AvatarGroupProps, AvatarGroupTheme>(
  "div",
  "vane-avatar-group",
  {
    size: {
      margin: new MarginClassMapper(),
    },
    layout: {
      ...defaultLayoutClassMappers,
      flexDirection: new DirectionClassMapper(),
    },
  },
  avatarGroupDefaults,
  AVATAR_GROUP_CATEGORIES,
  undefined,
  'ui'
);
