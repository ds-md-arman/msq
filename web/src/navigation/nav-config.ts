import {
  BookOpen,
  ChartColumn,
  HandCoins,
  House,
  LayoutDashboard,
  Megaphone,
  MapPin,
  PhoneCall,
  PiggyBank,
  Receipt,
  Settings,
  Shield,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '../types/roles'

export interface NavItem {
  to: string
  labelKey: string
  icon: LucideIcon
  roles: Role[]
}

export interface NavSection {
  titleKey: string
  items: NavItem[]
}

export const navSections: NavSection[] = [
  {
    titleKey: 'nav.section.manage',
    items: [
      {
        to: '/',
        labelKey: 'nav.dashboard',
        icon: LayoutDashboard,
        roles: ['admin', 'collector'],
      },
      {
        to: '/notices',
        labelKey: 'nav.notices',
        icon: Megaphone,
        roles: ['admin', 'collector'],
      },
      {
        to: '/funds',
        labelKey: 'nav.funds',
        icon: PiggyBank,
        roles: ['admin', 'collector'],
      },
      {
        to: '/areas',
        labelKey: 'nav.areas',
        icon: MapPin,
        roles: ['admin'],
      },
      {
        to: '/houses',
        labelKey: 'nav.houses',
        icon: House,
        roles: ['admin', 'collector'],
      },
      {
        to: '/families',
        labelKey: 'nav.families',
        icon: Users,
        roles: ['admin', 'collector'],
      },
    ],
  },
  {
    titleKey: 'nav.section.finance',
    items: [
      {
        to: '/collections',
        labelKey: 'nav.collections',
        icon: HandCoins,
        roles: ['admin', 'collector'],
      },
      {
        to: '/dues',
        labelKey: 'nav.dues',
        icon: Wallet,
        roles: ['admin', 'collector'],
      },
      {
        to: '/unpaid',
        labelKey: 'nav.unpaid',
        icon: PhoneCall,
        roles: ['admin', 'collector'],
      },
      {
        to: '/finance',
        labelKey: 'nav.finance',
        icon: BookOpen,
        roles: ['admin'],
      },
      {
        to: '/reports',
        labelKey: 'nav.reports',
        icon: ChartColumn,
        roles: ['admin', 'collector'],
      },
    ],
  },
  {
    titleKey: 'nav.section.system',
    items: [
      {
        to: '/contribution-types',
        labelKey: 'nav.contributionTypes',
        icon: Receipt,
        roles: ['admin'],
      },
      {
        to: '/users',
        labelKey: 'nav.users',
        icon: Shield,
        roles: ['admin'],
      },
      {
        to: '/settings',
        labelKey: 'nav.settings',
        icon: Settings,
        roles: ['admin'],
      },
    ],
  },
]
