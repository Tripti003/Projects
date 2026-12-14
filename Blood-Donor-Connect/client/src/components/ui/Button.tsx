import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#C6283D] text-white hover:bg-[#A81F32] shadow-[0_10px_24px_rgba(198,40,61,0.22)] focus-visible:ring-[#C6283D]/30',
  secondary:
    'bg-[#172B4D] text-white hover:bg-[#253D66] shadow-sm focus-visible:ring-[#172B4D]/25',
  outline:
    'border border-[#E6E9F2] bg-white text-[#172B4D] hover:bg-[#F7F8FC] hover:border-[#D0D5DD] focus-visible:ring-[#172B4D]/15',
  ghost:
    'bg-transparent text-[#667085] hover:bg-[#F7F8FC] hover:text-[#172B4D] focus-visible:ring-[#172B4D]/15',
  success:
    'bg-[#21966B] text-white hover:bg-[#1B7B57] shadow-sm focus-visible:ring-[#21966B]/30',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4.5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-sm gap-2 rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-55 active:scale-[0.99] ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {isLoading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
}
