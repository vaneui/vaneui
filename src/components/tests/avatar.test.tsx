import '@testing-library/jest-dom';
import { createRef, Fragment, type ReactElement, type ReactNode } from 'react';
import { render, fireEvent } from '@testing-library/react';

import { Avatar, AvatarGroup, ThemeProvider, defaultTheme } from '../../index';
import { getInitials } from '../ui/avatar/avatarInitials';

const renderUi = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

const avatars = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.vane-avatar')) as HTMLElement[];

describe('Avatar', () => {
  describe('content', () => {
    it('should render the image with the name as its text alternative', () => {
      const { container } = renderUi(<Avatar src="/ada.png" name="Ada Lovelace" />);
      const img = container.querySelector('img') as HTMLImageElement;
      expect(img).toHaveAttribute('src', '/ada.png');
      expect(img).toHaveAttribute('alt', 'Ada Lovelace');
      expect(img).toHaveClass('vane-avatar-image');
      // the image carries the name, so the box is not a second image of it
      expect(avatars(container)[0]).not.toHaveAttribute('role');
    });

    it('should prefer alt over name for the image', () => {
      const { container } = renderUi(<Avatar src="/ada.png" name="Ada Lovelace" alt="Ada, profile photo" />);
      expect(container.querySelector('img')).toHaveAttribute('alt', 'Ada, profile photo');
    });

    it('should give a decorative image an empty alt when there is no name', () => {
      const { container } = renderUi(<Avatar src="/ada.png" />);
      expect(container.querySelector('img')).toHaveAttribute('alt', '');
    });

    it('should fall back to the initials when the image fails, and try a new src again', () => {
      const { container, rerender } = renderUi(<Avatar src="/broken.png" name="Ada Lovelace" />);
      fireEvent.error(container.querySelector('img') as HTMLImageElement);
      expect(container.querySelector('img')).toBeNull();
      expect(avatars(container)[0]).toHaveTextContent('AL');

      rerender(<ThemeProvider theme={defaultTheme}><Avatar src="/other.png" name="Ada Lovelace" /></ThemeProvider>);
      expect(container.querySelector('img')).toHaveAttribute('src', '/other.png');
    });

    it('should still call an onError handler passed in imgProps', () => {
      const onError = jest.fn();
      const { container } = renderUi(<Avatar src="/broken.png" name="Ada" imgProps={{ onError, loading: 'lazy' }} />);
      const img = container.querySelector('img') as HTMLImageElement;
      expect(img).toHaveAttribute('loading', 'lazy');
      fireEvent.error(img);
      expect(onError).toHaveBeenCalledTimes(1);
    });

    it('should show the initials of the name as one image of that name', () => {
      const { container } = renderUi(<Avatar name="Grace Brewster Hopper" />);
      const avatar = avatars(container)[0];
      expect(avatar).toHaveTextContent('GH');
      expect(avatar).toHaveAttribute('role', 'img');
      expect(avatar).toHaveAttribute('aria-label', 'Grace Brewster Hopper');
    });

    it('should show its children before the initials', () => {
      const { container } = renderUi(<Avatar name="Design team"><svg data-testid="icon" /></Avatar>);
      expect(container.querySelector('[data-testid="icon"]')).toBeInTheDocument();
      expect(avatars(container)[0]).not.toHaveTextContent('DT');
      expect(avatars(container)[0]).toHaveAttribute('aria-label', 'Design team');
    });

    it('should show the person icon, hidden from assistive tech, with no image, name or children', () => {
      const { container } = renderUi(<Avatar />);
      const avatar = avatars(container)[0];
      const svg = avatar.querySelector('svg') as SVGElement;
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(avatar).not.toHaveAttribute('role');
    });

    it('should hide a decorative avatar (empty alt) from assistive tech, image or not', () => {
      const { container } = renderUi(
        <>
          <Avatar alt="" name="Ada Lovelace" />
          <Avatar alt="" />
          <Avatar alt="" src="/broken.png" name="Grace Hopper" />
        </>
      );
      const [initials, icon, broken] = avatars(container);
      for (const avatar of [initials, icon]) {
        expect(avatar).toHaveAttribute('aria-hidden', 'true');
        expect(avatar).not.toHaveAttribute('role');
        expect(avatar).not.toHaveAttribute('aria-label');
      }
      expect(initials).toHaveTextContent('AL');
      // with its image the empty alt of the image does it; once the image fails, the avatar does
      expect(broken.querySelector('img')).toHaveAttribute('alt', '');
      fireEvent.error(broken.querySelector('img') as HTMLImageElement);
      expect(broken).toHaveTextContent('GH');
      expect(broken).toHaveAttribute('aria-hidden', 'true');
    });

    it('should let a role passed in win over the picture role', () => {
      const { container } = renderUi(<Avatar name="Ada" role="presentation" />);
      expect(avatars(container)[0]).toHaveAttribute('role', 'presentation');
    });
  });

  describe('initials', () => {
    it.each([
      ['Ada Lovelace', 'AL'],
      ['ada', 'A'],
      ['  ada   lovelace  ', 'AL'],
      ['Grace Brewster Hopper', 'GH'],
      ['élodie durand', 'ÉD'],
      ['𝒜lice Bob', '𝒜B'],
      ['   ', ''],
      // whole letters as a reader sees them: a separate accent, a flag, a joined emoji, a Hangul syllable
      ['e\u0301lodie durand', '\u00c9D'],
      ['Zoe\u0308 e\u0301mile', 'Z\u00c9'],
      ['\u{1F1EB}\u{1F1F7} Team', '\u{1F1EB}\u{1F1F7}T'],
      ['\u{1F469}\u{1F3FD}\u200D\u{1F4BB} Dev', '\u{1F469}\u{1F3FD}\u200D\u{1F4BB}D'],
      ['\u2764\uFE0F Club', '\u2764\uFE0FC'],
      ['\u1112\u1161\u11AB \u1100\u1161\u11BC', '\uD55C\uAC15'],
    ])('%j -> %j', (name, expected) => {
      expect(getInitials(name)).toBe(expected);
    });

    it('should not follow the host locale, so server and browser render the same letters', () => {
      // a host whose default locale is Turkish upper-cases "i" to "İ"
      const original = String.prototype.toLocaleUpperCase;
      const turkishHost = jest.spyOn(String.prototype, 'toLocaleUpperCase')
        .mockImplementation(function (this: string, locales?: Intl.LocalesArgument) {
          return original.call(this, locales ?? 'tr-TR');
        });
      try {
        expect('i'.toLocaleUpperCase()).toBe('İ');
        expect(getInitials('ilker yilmaz')).toBe('IY');
        const { container } = renderUi(<Avatar name="ilker yilmaz" />);
        expect(avatars(container)[0]).toHaveTextContent('IY');
      } finally {
        turkishHost.mockRestore();
      }
    });
  });

  describe('styling', () => {
    it('should render a neutral circle at md by default', () => {
      const { container } = renderUi(<Avatar name="Ada" />);
      const avatar = avatars(container)[0];
      expect(avatar.tagName).toBe('SPAN');
      expect(avatar).toHaveAttribute('data-size', 'md');
      expect(avatar).toHaveAttribute('data-appearance', 'secondary');
      expect(avatar).toHaveAttribute('data-variant', 'outline');
      expect(avatar).toHaveClass('vane-avatar', 'size-(--size)', 'rounded-full', 'inline-flex', 'items-center', 'justify-center', 'overflow-hidden', 'shrink-0', 'font-medium');
    });

    it.each(['xs', 'sm', 'md', 'lg', 'xl'] as const)('should take the %s size', (size) => {
      const { container } = renderUi(<Avatar name="Ada" {...{ [size]: true }} />);
      expect(avatars(container)[0]).toHaveAttribute('data-size', size);
    });

    it('should take the shape, appearance and variant props', () => {
      const { container } = renderUi(<Avatar name="Ada" rounded primary filled />);
      const avatar = avatars(container)[0];
      expect(avatar).toHaveClass('rounded-(--br)');
      expect(avatar).toHaveAttribute('data-appearance', 'primary');
      expect(avatar).toHaveAttribute('data-variant', 'filled');
    });

    it('should not leak boolean props or its own props to the DOM', () => {
      const { container } = renderUi(<Avatar name="Ada" lg primary filled sharp imgProps={{ loading: 'lazy' }} />);
      const avatar = avatars(container)[0];
      for (const attr of ['lg', 'primary', 'filled', 'sharp', 'name', 'imgprops', 'src', 'alt']) {
        expect(avatar).not.toHaveAttribute(attr);
      }
    });

    it('should merge className and forward the ref', () => {
      const ref = createRef<HTMLSpanElement>();
      const { container } = renderUi(<Avatar ref={ref} name="Ada" className="custom-avatar" />);
      expect(avatars(container)[0]).toHaveClass('custom-avatar', 'vane-avatar');
      expect(ref.current).toBe(avatars(container)[0]);
    });

    it('should take another tag', () => {
      const { container } = renderUi(<Avatar tag="div" name="Ada" />);
      expect(avatars(container)[0].tagName).toBe('DIV');
    });
  });
});

describe('AvatarGroup', () => {
  it('should render a group row of avatars', () => {
    const { container } = renderUi(
      <AvatarGroup aria-label="Editors">
        <Avatar name="Ada Lovelace" />
        <Avatar name="Alan Turing" />
      </AvatarGroup>
    );
    const group = container.querySelector('.vane-avatar-group') as HTMLElement;
    expect(group.tagName).toBe('DIV');
    expect(group).toHaveAttribute('role', 'group');
    expect(group).toHaveAttribute('aria-label', 'Editors');
    expect(group).toHaveClass('flex', 'flex-row', 'items-center');
    expect(avatars(container)).toHaveLength(2);
  });

  it('should give its size to the avatars, and let an avatar keep its own', () => {
    const { container } = renderUi(
      <AvatarGroup lg>
        <Avatar name="Ada" />
        <Avatar name="Alan" xs />
      </AvatarGroup>
    );
    const [first, second] = avatars(container);
    expect(first).toHaveAttribute('data-size', 'lg');
    expect(second).toHaveAttribute('data-size', 'xs');
  });

  it('should show at most `max` avatars and count the rest in one "+N" avatar', () => {
    const { container } = renderUi(
      <AvatarGroup max={2}>
        <Avatar name="A" />
        <Avatar name="B" />
        <Avatar name="C" />
        <Avatar name="D" />
      </AvatarGroup>
    );
    const shown = avatars(container);
    expect(shown).toHaveLength(3);
    expect(shown[2]).toHaveTextContent('+2');
    expect(shown[2]).toHaveAttribute('data-size', 'md');
  });

  it('should count against `total` when the children are only the first few', () => {
    const { container } = renderUi(
      <AvatarGroup total={120}>
        <Avatar name="A" />
        <Avatar name="B" />
      </AvatarGroup>
    );
    const shown = avatars(container);
    expect(shown).toHaveLength(3);
    expect(shown[2]).toHaveTextContent('+118');
  });

  it('should name the "+N" avatar for the people it stands for, and pass its length to the stylesheet', () => {
    const { container } = renderUi(
      <AvatarGroup total={1250}>
        <Avatar name="A" />
        <Avatar name="B" />
        <Avatar name="C" />
      </AvatarGroup>
    );
    const counted = avatars(container)[3];
    expect(counted).toHaveTextContent('+1247');
    expect(counted).toHaveAttribute('role', 'img');
    expect(counted).toHaveAttribute('aria-label', '1247 more');
    expect(counted.style.getPropertyValue('--vane-avatar-chars')).toBe('5');
  });

  it('should add no "+N" avatar when everything shows, and ignore empty children', () => {
    const { container } = renderUi(
      <AvatarGroup max={5}>
        <Avatar name="A" />
        {null}
        {false}
        <Avatar name="B" />
      </AvatarGroup>
    );
    expect(avatars(container)).toHaveLength(2);
  });

  describe('avatars inside a fragment', () => {
    const people = (names: string) => [...names].map(name => <Avatar key={name} name={name} />);
    const letters = (container: HTMLElement) => avatars(container).map(avatar => avatar.textContent).join('');

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it.each<[string, ReactNode]>([
      ['one fragment', <>{people('ABCDE')}</>],
      ['a fragment written out', <><Avatar name="A" /><Avatar name="B" /><Avatar name="C" /><Avatar name="D" /><Avatar name="E" /></>],
      ['a fragment in a fragment', <><><Avatar name="A" /><Avatar name="B" /></>{people('CDE')}</>],
      ['a fragment after an avatar', [<Avatar key="A" name="A" />, <Fragment key="rest">{people('BCDE')}</Fragment>]],
      ['two fragments with the same keys in them', [
        <Fragment key="1"><Avatar key="x" name="A" /><Avatar key="y" name="B" /></Fragment>,
        <Fragment key="2"><Avatar key="x" name="C" /><Avatar key="y" name="D" /><Avatar key="z" name="E" /></Fragment>,
      ]],
      ['a fragment with empty children', <>{null}{people('AB')}{false}{people('CDE')}{undefined}</>],
    ])('should count towards max: %s', (_name, children) => {
      const error = jest.spyOn(console, 'error').mockImplementation(() => {});
      const { container } = renderUi(<AvatarGroup max={2}>{children}</AvatarGroup>);
      expect(letters(container)).toBe('AB+3');
      expect(avatars(container)[2]).toHaveAccessibleName('3 more');
      expect(error).not.toHaveBeenCalled();
    });

    it('should count towards total', () => {
      const { container } = renderUi(<AvatarGroup total={10}><>{people('ABC')}</></AvatarGroup>);
      expect(letters(container)).toBe('ABC+7');
    });

    it('should all show without max, and an empty fragment is no avatar', () => {
      const { container } = renderUi(<AvatarGroup max={3}><></><>{people('ABC')}</></AvatarGroup>);
      expect(letters(container)).toBe('ABC');
    });

    it('should keep the avatar it had when the one before it goes', () => {
      const ui = (names: string) => (
        <ThemeProvider theme={defaultTheme}>
          <AvatarGroup max={3}><>{people(names)}</></AvatarGroup>
        </ThemeProvider>
      );
      const { container, rerender } = render(ui('ABC'));
      const second = avatars(container)[1];
      rerender(ui('BC'));
      expect(avatars(container)[0]).toBe(second);
    });
  });

  it('should not leak its props to the DOM, and forward the ref', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = renderUi(<AvatarGroup ref={ref} sm max={1} total={3}><Avatar name="A" /></AvatarGroup>);
    const group = container.querySelector('.vane-avatar-group') as HTMLElement;
    expect(ref.current).toBe(group);
    for (const attr of ['sm', 'max', 'total']) {
      expect(group).not.toHaveAttribute(attr);
    }
  });
});
