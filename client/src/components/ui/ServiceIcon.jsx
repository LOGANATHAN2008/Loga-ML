import {
  Activity,
  CalendarCheck,
  Code,
  Monitor,
  Palette,
  Search,
  Server,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Workflow,
  Wrench,
  Zap,
} from 'lucide-react';

const ICON_MAP = {
  Monitor,
  Palette,
  ShoppingCart,
  CalendarCheck,
  Code,
  Smartphone,
  Search,
  Wrench,
  Server,
  Workflow,
  Sparkles,
  ShieldCheck,
  Activity,
  Zap,
};

export default function ServiceIcon({ name, className = '', size = 28, strokeWidth = 1.75 }) {
  const Icon = ICON_MAP[name] || Code;
  return (
    <Icon
      size={size}
      strokeWidth={strokeWidth}
      className={`text-blue-600 shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
