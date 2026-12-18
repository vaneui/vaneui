import { Children, forwardRef, isValidElement, useMemo } from 'react';
import type React from 'react';
import type { AvatarGroupProps } from "./AvatarGroupProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { resolvePassedSize } from "../label/LabelSizeContext";
import { AvatarGroupContext } from "./AvatarGroupContext";
import { Avatar } from "./Avatar";
import { defaultAvatarGroupTheme } from "./defaultAvatarGroupTheme";

export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(
  function AvatarGroup({ max, total, children, ...props }, ref) {
    const theme = useTheme();
    const groupTheme = theme?.avatarGroup ?? defaultAvatarGroupTheme;
    // the group's resolved size (explicit prop > theme default) is the avatars' size default; the
    // group's built-in size gives way to a ThemeProvider default for Avatar
    const passed = resolvePassedSize(props, groupTheme, groupTheme, { size: null, chosen: false });
    const size = useMemo(() => ({ size: passed.size, chosen: passed.chosen }), [passed.size, passed.chosen]);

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
