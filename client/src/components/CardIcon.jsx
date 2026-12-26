import {
  CloudRain,
  AlertTriangle,
  Zap,
  Eye,
  HeartOff,
  Activity,
  Dices,
  Scale,
  Pill,
  HeartHandshake,
  Skull,
  RotateCcw,
  Shuffle,
  FileText,
} from 'lucide-react';

const ICON_MAP = {
  CloudRain,
  AlertTriangle,
  Zap,
  Eye,
  HeartOff,
  Activity,
  Dices,
  Scale,
  Pill,
  HeartHandshake,
  Skull,
  RotateCcw,
  Shuffle,
};

export default function CardIcon({ name, className = 'w-5 h-5', style }) {
  const IconComponent = ICON_MAP[name] || FileText;
  return <IconComponent className={className} style={style} />;
}
