import React from 'react';
import {
  Badge, Button, Card, Container, Field, Input, ModalCloseButton, Popup, PopupTrigger, Row, Select, Td, Text, Th, ThemeProvider, Tooltip,
} from '../../index';
import type * as Library from '../../index';
import type {
  BadgeProps, ButtonProps, CardProps, FieldProps, IconButtonProps, InputProps, LinkProps, ModalProps, PopupTriggerProps, RowProps,
  SelectProps, TdProps, TextareaProps, ThemeDefaults, ThemeExtraClasses, TooltipProps,
} from '../../index';

// What TypeScript lets an app write once props have a new and a deprecated name. This file fails to
// compile, in Jest and in `npm run type-check`, while a rule below does not hold, and the error names
// the components that break it: the rules are held over every exported component, read from the
// package's own types. propAliases.test.tsx checks what the names do.

// ---- every component ----

type Lib = typeof Library;
/** The exported functions and forwardRef objects with a component's name. */
type ComponentName = {
  [K in keyof Lib]: K extends Capitalize<K> ? (Lib[K] extends (props: never) => unknown ? K : never) : never
}[keyof Lib];
type PropsOf<C extends ComponentName> = Lib[C] extends (props: infer P) => unknown ? P : never;

/** Whether `<X name={value}>` compiles for a value of type V. */
type Accepts<P, Name extends string, V> = Name extends keyof P ? ([V] extends [P[Name]] ? true : false) : false;
/** The components that take a prop with a value of this type. */
type Taking<Name extends string, V> = { [C in ComponentName]: Accepts<PropsOf<C>, Name, V> extends true ? C : never }[ComponentName];

/** `true`, or the names that are wrong, which the compile error then shows. */
type Exactly<Got, Want> = [Exclude<Got, Want>] extends [never]
  ? ([Exclude<Want, Got>] extends [never] ? true : { missing: Exclude<Want, Got> })
  : { unexpected: Exclude<Got, Want> };
const holds = <Rule,>(rule: Rule) => expect(rule).toBe(true);

const Router = (props: { href?: string; children?: React.ReactNode }) => <a {...props} />;

describe('a new name is taken wherever its old name is', () => {
  it('as, for every component that takes tag: an element name or a component', () => {
    holds<Exactly<Exclude<ComponentName, Taking<'tag', 'section'>>, 'ModalCloseButton' | 'PopupTrigger' | 'ThemeProvider'>>(true);
    holds<Exactly<Taking<'as', 'section'>, Taking<'tag', 'section'>>>(true);
    holds<Exactly<Taking<'as', typeof Router>, Taking<'tag', typeof Router>>>(true);
    holds<Exactly<Taking<'as', React.ElementType>, Taking<'tag', React.ElementType>>>(true);
    holds<Exactly<Taking<'as', 12>, never>>(true);
  });

  it('laptopHide, laptopShow, laptopStack and laptopWFull, next to the old names and the tablet ones', () => {
    holds<Exactly<Taking<'desktopHide', boolean>, Taking<'tabletHide', boolean>>>(true);
    holds<Exactly<Taking<'laptopHide', boolean>, Taking<'tabletHide', boolean>>>(true);
    holds<Exactly<Taking<'desktopShow', boolean>, Taking<'tabletShow', boolean>>>(true);
    holds<Exactly<Taking<'laptopShow', boolean>, Taking<'tabletShow', boolean>>>(true);
    holds<Exactly<Taking<'desktopStack', boolean>, Taking<'tabletStack', boolean>>>(true);
    holds<Exactly<Taking<'laptopStack', boolean>, Taking<'tabletStack', boolean>>>(true);
    holds<Exactly<Taking<'desktopWFull', boolean>, Taking<'tabletWFull', boolean>>>(true);
    holds<Exactly<Taking<'laptopWFull', boolean>, Taking<'tabletWFull', boolean>>>(true);
  });

  it('flexNowrap, next to flexNoWrap', () => {
    holds<Exactly<Taking<'flexNoWrap', boolean>, Taking<'flexWrapReverse', boolean>>>(true);
    holds<Exactly<Taking<'flexNowrap', boolean>, Taking<'flexWrapReverse', boolean>>>(true);
  });

  it('prefix and suffix as React nodes, on the fields that have sections', () => {
    holds<Exactly<Taking<'startSection', React.ReactElement>, 'Input' | 'Select' | 'Field'>>(true);
    holds<Exactly<Taking<'endSection', React.ReactElement>, 'Input' | 'Field'>>(true);
    holds<Exactly<Taking<'prefix', React.ReactNode>, 'Input' | 'Select' | 'Field'>>(true);
    holds<Exactly<Taking<'suffix', React.ReactNode>, 'Input' | 'Field'>>(true);
  });

  it('content, a React node, on PopupTrigger next to popup, and both can be left out', () => {
    holds<Exactly<Taking<'popup', React.ReactNode>, 'PopupTrigger'>>(true);
    holds<Exactly<Taking<'content', React.ReactNode>, 'PopupTrigger' | 'Tooltip'>>(true);
    type CanBeLeftOut<P> = Record<never, never> extends P ? true : false;
    holds<CanBeLeftOut<Pick<PopupTriggerProps, 'popup'>>>(true);
    holds<CanBeLeftOut<Omit<PopupTriggerProps, 'children'>>>(true);
  });

  it('radioGroup on Field, on or off, next to radiogroup', () => {
    holds<Accepts<FieldProps, 'radioGroup', boolean>>(true);
    holds<Accepts<FieldProps, 'radiogroup', boolean>>(true);
    holds<Exactly<Extract<Taking<'radioGroup', string>, 'Field'>, never>>(true);
    holds<Accepts<FieldProps, 'type', 'radioGroup'>>(true);
    holds<Accepts<FieldProps, 'type', 'radiogroup'>>(true);
  });
});

describe('an attribute of the HTML types that no component has', () => {
  it('color, content and prefix are rejected wherever they are not a prop of the component', () => {
    holds<Exactly<Taking<'color', string>, never>>(true);
    holds<Exactly<Taking<'content', string>, 'PopupTrigger' | 'Tooltip'>>(true);
    holds<Exactly<Taking<'prefix', string>, 'Input' | 'Select' | 'Field'>>(true);
  });

  it('align and valign are rejected on the table cells, which have alignMiddle and textRight', () => {
    holds<Exactly<Extract<Taking<'align', 'center'>, 'Td' | 'Th'>, never>>(true);
    holds<Exactly<Extract<Taking<'valign', 'top'>, 'Td'>, never>>(true);
  });

  it('reads as an error on the element', () => {
    const elements = [
      // @ts-expect-error the color of a component is its appearance: danger, success
      <Button key={1} color="red">Delete</Button>,
      // @ts-expect-error see above
      <Text key={2} color="red">Text</Text>,
      // @ts-expect-error see above
      <Input key={3} color="red" />,
      // @ts-expect-error a Card shows its children
      <Card key={4} content="Text" />,
      // @ts-expect-error a Popup shows its children
      <Popup key={5} anchorRef={{ current: null }} content="Text" />,
      // @ts-expect-error only a field has a prefix
      <Badge key={6} prefix="#">12</Badge>,
      // @ts-expect-error a Select has its chevron at the end
      <Select key={7} suffix="kg" />,
      // @ts-expect-error textRight
      <Td key={8} align="right">12</Td>,
      // @ts-expect-error alignMiddle
      <Td key={9} valign="middle">12</Td>,
      // @ts-expect-error textCenter
      <Th key={10} align="center">Total</Th>,
      // @ts-expect-error radioGroup is on or off
      <Field key={11} radioGroup="plan" label="Plan" />,
      // @ts-expect-error the close button is always a button
      <ModalCloseButton key={12} as="a" />,
      // @ts-expect-error the close button is always a button
      <ModalCloseButton key={13} tag="a" />,
    ];
    expect(elements).toHaveLength(13);
  });
});

describe('what an app writes with the new names, and wrote with the old ones', () => {
  it('compiles as props', () => {
    const elements = [
      <Button key={1} as={Router} href="/docs">Docs</Button>,
      <Card key={2} as="article" laptopHide>Card</Card>,
      <Row key={3} as="nav" laptopStack flexNowrap laptopWFull={false}><Text as="span" laptopShow>Text</Text></Row>,
      <Input key={4} prefix="$" suffix={<Text>USD</Text>} />,
      <Input key={5} prefix={12} suffix={['a', 'b']} />,
      <Select key={6} prefix={<svg />} />,
      <Field key={7} type="number" label="Price" prefix="$" suffix="USD" />,
      <Field key={8} radioGroup label="Plan" />,
      <Field key={9} type="radioGroup" label="Plan" as="fieldset" />,
      <PopupTrigger key={10} content={<Text>Popup</Text>}><Button>Open</Button></PopupTrigger>,
      <Tooltip key={11} as="span" content="Hint"><Button>Save</Button></Tooltip>,
      <Button key={12} tag={Router} href="/docs" desktopHide>Docs</Button>,
      <Row key={13} tag="nav" desktopStack flexNoWrap desktopWFull={false} desktopShow />,
      <Input key={14} startSection="$" endSection={<Text>USD</Text>} />,
      <Select key={15} startSection={<svg />} />,
      <Field key={16} radiogroup label="Plan" />,
      <Field key={17} type="radiogroup" label="Plan" startSection="$" endSection="USD" />,
      <PopupTrigger key={18} popup={<Text>Popup</Text>}><Button>Open</Button></PopupTrigger>,
      <PopupTrigger key={19} popup="Old" content={undefined}><Button>Open</Button></PopupTrigger>,
      <Td key={20} colSpan={2} headers="a" alignMiddle textRight>12</Td>,
      <Th key={21} scope="col" abbr="Amt" alignMiddle>Amount</Th>,
    ];
    expect(elements).toHaveLength(21);
  });

  it('compiles in a ThemeProvider, for every theme node that takes the old name', () => {
    /** The first keys of the nodes that take `Old` and not `New`. */
    type Lacking<T, Old extends string, New extends string> = {
      [K in keyof T]-?: LackingIn<NonNullable<T[K]>, Old, New> extends true ? K : never
    }[keyof T];
    type LackingIn<Node, Old extends string, New extends string> =
      Old extends keyof Node ? (New extends keyof Node ? false : true) : string extends keyof Node ? false
        : true extends { [K in keyof Node]-?: NonNullable<Node[K]> extends object ? LackingIn<NonNullable<Node[K]>, Old, New> : false }[keyof Node] ? true : false;

    holds<Exactly<Lacking<ThemeDefaults, 'desktopHide', 'laptopHide'>, never>>(true);
    holds<Exactly<Lacking<ThemeDefaults, 'desktopShow', 'laptopShow'>, never>>(true);
    holds<Exactly<Lacking<ThemeDefaults, 'desktopStack', 'laptopStack'>, never>>(true);
    holds<Exactly<Lacking<ThemeDefaults, 'desktopWFull', 'laptopWFull'>, never>>(true);
    holds<Exactly<Lacking<ThemeDefaults, 'flexNoWrap', 'flexNowrap'>, never>>(true);
    holds<Exactly<Lacking<ThemeDefaults, 'radiogroup', 'radioGroup'>, never>>(true);
    holds<Exactly<Lacking<ThemeExtraClasses, 'desktopHide', 'laptopHide'>, never>>(true);
    holds<Exactly<Lacking<ThemeExtraClasses, 'flexNoWrap', 'flexNowrap'>, never>>(true);

    const element = (
      <ThemeProvider
        themeDefaults={{ row: { laptopStack: true, flexNowrap: true }, card: { main: { desktopHide: false } }, field: { main: { radioGroup: true } } }}
        extraClasses={{ row: { laptopStack: 'mine', desktopStack: 'mine' } }}
        themeOverride={(theme) => {
          theme.row.themes.layout.hide.desktopHide = 'hidden';
          theme.row.themes.layout.wrap.flexNoWrap = 'flex-nowrap';
          theme.row.themes.size.breakpoint.desktopStack = 'flex-col';
          theme.row.themes.layout.width.desktopWFull = 'w-full';
          return theme;
        }}
      ><Row /></ThemeProvider>
    );
    expect(element.type).toBe(ThemeProvider);
  });

  it('an app\'s own props type can still extend a component\'s', () => {
    // an interface can extend an object type only: props that became a union would break it
    interface MyButtonProps extends ButtonProps { track?: string }
    interface MyIconButtonProps extends IconButtonProps { track?: string }
    interface MyBadgeProps extends BadgeProps { count?: number }
    interface MyCardProps extends CardProps { heading?: string }
    interface MyRowProps extends RowProps { heading?: string }
    interface MyInputProps extends InputProps { mask?: string }
    interface MyTextareaProps extends TextareaProps { counter?: boolean }
    interface MySelectProps extends SelectProps { items?: string[] }
    interface MyLinkProps extends LinkProps { track?: string }
    interface MyModalProps extends ModalProps { step?: number }
    interface MyTooltipProps extends TooltipProps { shortcut?: string }
    interface MyPopupTriggerProps extends PopupTriggerProps { track?: string }
    interface MyTdProps extends TdProps { amount?: number }

    type IsUnion<T, All = T> = T extends unknown ? ([All] extends [T] ? false : true) : never;
    type Unions = { [C in ComponentName]: true extends IsUnion<PropsOf<C>> ? C : never }[ComponentName];
    // Progress already is one: with `value`, or without it when it is indeterminate
    holds<Exactly<Unions, 'Progress'>>(true);

    type Mine = MyButtonProps & MyIconButtonProps & MyBadgeProps & MyCardProps & MyRowProps & MyInputProps & MyTextareaProps & MySelectProps
      & MyLinkProps & MyModalProps & MyTooltipProps & MyPopupTriggerProps & MyTdProps;
    holds<Accepts<Mine, 'laptopHide', true>>(true);
    const MyButton = ({ track, ...props }: MyButtonProps) => <Button data-track={track} {...props} />;
    expect(<MyButton as="span" laptopHide track="save" />).toBeTruthy();
  });

  it('an app\'s own props type can extend a field\'s and the HTML attributes, without their prefix', () => {
    // @ts-expect-error the prefix of an Input is content, the one of the HTML attributes a string
    interface Conflicting extends InputProps, React.InputHTMLAttributes<HTMLInputElement> { mask?: string }
    interface MyInputProps extends InputProps, Omit<React.InputHTMLAttributes<HTMLInputElement>, 'prefix'> { mask?: string }
    interface MySelectProps extends SelectProps, Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'prefix'> { items?: string[] }
    holds<Accepts<MyInputProps, 'prefix', React.ReactElement>>(true);
    holds<Accepts<MySelectProps, 'prefix', React.ReactElement>>(true);
    holds<Accepts<Conflicting, 'mask', string>>(true);
    const MyInput = ({ mask, ...props }: MyInputProps) => <Input data-mask={mask} {...props} />;
    expect(<MyInput mask="00-00" prefix={<svg />} maxLength={5} />).toBeTruthy();
  });

  it('attributes of an element can be spread on a Field without their radioGroup', () => {
    const attributes: React.HTMLAttributes<HTMLElement> = { id: 'plan', title: 'Plan' };
    const { radioGroup: _radioGroup, ...rest } = attributes;
    const omitted: Omit<React.HTMLAttributes<HTMLElement>, 'radioGroup'> = attributes;
    expect([
      <Field key={1} label="Plan" {...rest} />,
      <Field key={2} label="Plan" {...omitted} />,
      // @ts-expect-error radioGroup is a string there, and on or off here
      <Field key={3} label="Plan" {...attributes} />,
    ]).toHaveLength(3);
  });

  it('props typed as an element\'s attributes can still be spread on a component', () => {
    const forInput: React.InputHTMLAttributes<HTMLInputElement> = { placeholder: 'Name', color: 'red', prefix: 'og:' };
    const forAny: React.HTMLAttributes<HTMLElement> = { role: 'note', color: 'red', content: 'x', prefix: 'og:' };
    const forDiv: React.HTMLAttributes<HTMLDivElement> = forAny;
    const forCell: React.TdHTMLAttributes<HTMLTableCellElement> = { colSpan: 2, align: 'right', valign: 'top' };
    const forSelect: React.SelectHTMLAttributes<HTMLSelectElement> = { multiple: false, prefix: 'og:' };
    expect([
      <Input key={1} {...forInput} />, <Card key={2} {...forAny} />, <Button key={3} {...forAny} />, <Container key={4} {...forDiv} />,
      <Td key={5} {...forCell} />, <Select key={6} {...forSelect} />,
    ]).toHaveLength(6);

    // The same for every component, but Field, whose radioGroup is on or off and no attribute.
    // Some components take children or a defaultValue of a narrower type than a <div>.
    type Shared<P, H> = Exclude<keyof P & keyof H, 'children' | 'defaultValue'>;
    type Refused<P, H> = { [K in Shared<P, H>]: H[K] extends P[K] ? never : K }[Shared<P, H>];
    type Refusing = { [C in ComponentName]: [Refused<PropsOf<C>, React.HTMLAttributes<HTMLElement>>] extends [never] ? never : C }[ComponentName];
    holds<Exactly<Exclude<Refusing, 'Field'>, never>>(true);
  });
});
