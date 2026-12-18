'use client';

import React, { ButtonHTMLAttributes, forwardRef, useCallback } from 'react';
import { StaticImport } from 'next/dist/shared/lib/get-img-props';
import Image from 'next/image';
import Link from 'next/link';

import { cva, VariantProps } from 'class-variance-authority';
import tw from 'tailwind-styled-components';

import { cn } from '@/lib/cn';

const buttonVariants = cva(
  `relative flex flex-1 justify-center font-sans items-center cursor-pointer select-none text-black outline transition-[transform,box-shadow,background-color,opacity] duration-75 ease-out active:duration-0 active:translate-y-1 active:shadow-none hover:translate-y-[2px] focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent`,
  {
    variants: {
      themeColor: {
        red: 'bg-red-300 outline-red-700 shadow-[0_6px_0_0.2px_theme(colors.red.500),0_6px_0_1.5px_theme(colors.red.700),0_12px_0_0.2px_#fca5a530] hover:shadow-[0_5px_0_0.2px_theme(colors.red.500),0_5px_0_1.5px_theme(colors.red.700)]',
        blue: 'bg-blue-300 outline-blue-700 shadow-[0_6px_0_0.2px_theme(colors.blue.500),0_6px_0_1.5px_theme(colors.blue.700),0_12px_0_0.2px_#93c5fd30] hover:shadow-[0_5px_0_0.2px_theme(colors.blue.500),0_5px_0_1.5px_theme(colors.blue.700)]',
        green:
          'bg-green-300 outline-green-700 shadow-[0_6px_0_0.2px_theme(colors.green.500),0_6px_0_1.5px_theme(colors.green.700),0_12px_0_0.2px_#86efac30] hover:shadow-[0_5px_0_0.2px_theme(colors.green.500),0_5px_0_1.5px_theme(colors.green.700)]',
        google:
          'text-white bg-[#4e8ef0] outline-[#0c52c7] shadow-[0_6px_0_0.2px_#2572f1,0_6px_0_1.5px_#0c52c7,0_12px_0_0.2px_#0c52c730] hover:shadow-[0_5px_0_0.2px_#2572f1,0_5px_0_1.5px_#0c52c7]',
      },
      size: {
        md: 'px-3 py-2 rounded-md text-base',
        lg: 'px-10 py-4 rounded-lg text-lg',
        icon: 'p-3 rounded-lg',
      },
      disabled: {
        true: '!opacity-[0.4] pointer-events-none',
        false: null,
      },
    },
    defaultVariants: {
      themeColor: 'red',
      size: 'lg',
      disabled: false,
    },
  }
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  ref?: React.Ref<HTMLButtonElement>;

  preIconNode?: StaticImport;
  postIconNode?: StaticImport;
  isLoading?: boolean;
  link?: string;
  iconSize?: number;
  disabled?: boolean;
  prefetch?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      type,
      preIconNode,
      postIconNode,
      isLoading,
      link,
      iconSize,
      size,
      disabled,
      themeColor,
      className,
      children,
      onClick,
      prefetch,
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || isLoading);

    const getIconNode = (iconNode?: StaticImport) => {
      return iconNode && <Image width={iconSize ?? 24} height={iconSize ?? 24} src={iconNode} alt="" />;
    };

    const handleLinkClick = useCallback(
      (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (isDisabled) {
          e.preventDefault();
          return;
        }
        if (onClick) {
          (onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>)(e);
        }
      },
      [isDisabled, onClick]
    );

    const classes = cn(
      buttonVariants({
        themeColor,
        size,
        disabled: isDisabled,
      }),
      className
    );

    const loaderSizeClass = size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
    const loaderBorderClass = themeColor === 'google' ? 'border-white' : 'border-black';

    const content = (
      <>
        <span className={cn('inline-flex items-center justify-center', isLoading && 'invisible')}>
          {getIconNode(preIconNode)}
          {children && <>&nbsp;{children}&nbsp;</>}
          {getIconNode(postIconNode)}
        </span>
        {isLoading && (
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <Loader className={cn(loaderSizeClass, loaderBorderClass)} />
          </span>
        )}
      </>
    );

    if (link) {
      return (
        <Link
          href={link}
          prefetch={prefetch}
          onClick={handleLinkClick}
          aria-disabled={isDisabled}
          aria-busy={Boolean(isLoading)}
          tabIndex={isDisabled ? -1 : undefined}
          className={classes}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        type={type}
        disabled={isDisabled}
        aria-busy={Boolean(isLoading)}
        onClick={onClick}
        ref={ref}
        className={classes}
        {...props}
      >
        {content}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;

const Loader = tw.span`
  animate-spin
  rounded-full
  border-2
  border-dashed
`;
