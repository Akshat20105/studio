import type { Role } from '@/lib/types';
import {
  Skull,
  HeartPulse,
  BadgeCheck,
  User,
  CircleHelp,
  type LucideProps,
} from 'lucide-react';

export const RoleIcon = ({
  role,
  ...props
}: { role: Role | null } & LucideProps) => {
  switch (role) {
    case 'mafia':
      return <Skull {...props} />;
    case 'doctor':
      return <HeartPulse {...props} />;
    case 'cop':
      return <BadgeCheck {...props} />;
    case 'civilian':
      return <User {...props} />;
    default:
      return <CircleHelp {...props} />;
  }
};
