import {
  BookOpen,
  Briefcase,
  Brush,
  Code2,
  Cpu,
  Globe,
  MessageSquare,
  Palette,
} from 'lucide-react';
import { CATEGORY_STYLES } from '../utils/formatters';

const ICONS = {
  Programming: Code2,
  'Web Development': Globe,
  'AI & Machine Learning': Cpu,
  Design: Palette,
  Communication: MessageSquare,
  Business: Briefcase,
  Academics: BookOpen,
  'Creative Skills': Brush,
};

export default function CategoryIcon({ category, size = 'md' }) {
  const Icon = ICONS[category] || Code2;
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.Programming;
  const sizeClass = size === 'sm' ? 'h-8 w-8 rounded-xl' : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div className={`flex shrink-0 items-center justify-center ${sizeClass} ${style.iconBg}`}>
      <Icon className={iconSize} />
    </div>
  );
}
