import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import styles from "./Button.module.css";

export type ButtonVariant = "ink" | "soft" | "ghost" | "danger";

type Common = {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  /** 버튼 오른쪽 안쪽 배지 (레퍼런스의 "Download for iOS [$2.99]") */
  badge?: ReactNode;
  block?: boolean;
  children: ReactNode;
  className?: string;
};

type AsButton = Common & ButtonHTMLAttributes<HTMLButtonElement> & { to?: undefined; href?: undefined };
type AsLink = Common & { to: string; href?: undefined; onClick?: () => void; title?: string };
type AsAnchor = Common & { href: string; to?: undefined; download?: boolean | string; title?: string };

export type ButtonProps = AsButton | AsLink | AsAnchor;

/** 알약 버튼. to를 주면 내부 링크, href를 주면 일반 링크, 아니면 button */
export function Button(props: ButtonProps) {
  const { variant = "soft", size = "md", badge, block, children, className } = props;
  const cls = [styles.button, styles[variant], styles[size], block ? styles.block : "", className ?? ""].join(" ");
  const content = (
    <>
      <span className={styles.label}>{children}</span>
      {badge !== undefined && badge !== null && badge !== false && <span className={styles.badge}>{badge}</span>}
    </>
  );

  if (props.to !== undefined) {
    return <Link className={cls} to={props.to} onClick={props.onClick} title={props.title}>{content}</Link>;
  }
  if (props.href !== undefined) {
    return <a className={cls} href={props.href} download={props.download} title={props.title}>{content}</a>;
  }

  const { variant: _v, size: _s, badge: _b, block: _bl, className: _c, children: _ch, type = "button", ...rest } = props as AsButton;
  return <button type={type} className={cls} {...rest}>{content}</button>;
}
