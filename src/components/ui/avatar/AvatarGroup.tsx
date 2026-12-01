import { Children, forwardRef, isValidElement } from 'react';
import type React from 'react';
import type { AvatarGroupProps } from "./AvatarGroupProps";
import type { SizeKey } from "../props";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { AvatarGroupContext } from "./AvatarGroupContext";
import { Avatar } from "./Avatar";
import { defaultAvatarGroupTheme } from "./defaultAvatarGroupTheme";

export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(
  function AvatarGroup({ max, total, children, ...props }, ref) {
    const theme = useTheme();
    const groupTheme = theme?.avatarGroup ?? defaultAvatarGroupTheme;
    // the group's resolved size (explicit prop > theme default) is the avatars' size default
    const size = (pickFirstTruthyKeyByCategory(
      props as unknown as Record<string, unknown>,
      groupTheme.defaults as unknown as Record<string, unknown>,
      'size'
    ) ?? null) as SizeKey | null;

    const items = Children.toArray(children).filter(isValidElement);
    const limit = typeof max === 'number' && Number.isFinite(max) && max >= 0 ? Math.floor(max) : items.length;
    const shown = items.slice(0, limit);
    const count = Math.max(typeof total === 'number' && Number.isFinite(total) ? Math.floor(total) : 0, items.length);
    const rest = count - shown.length;
    // The "+N" avatar is one picture named for the people it stands for. The stylesheet sets a
    // long count smaller from its length (--vane-avatar-chars), so it stays inside the circle.
    const restLabel = `+${rest}`;

    return (
      <AvatarGroupContext.Provider value={size}>
        <ThemedComponent ref={ref} theme={groupTheme} role="group" {...props}>
          {shown}
          {rest > 0 ? (
            <Avatar
              name={`${rest} more`}
              style={{ '--vane-avatar-chars': restLabel.length } as React.CSSProperties}
            >
              {restLabel}
            </Avatar>
          ) : null}
        </ThemedComponent>
      </AvatarGroupContext.Provider>
    );
  }
);

AvatarGroup.displayName = 'AvatarGroup';
