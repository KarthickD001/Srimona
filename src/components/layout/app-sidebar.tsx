
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import {
  Bell,
  Home,
  LineChart,
  Package,
  Pill,
  ShoppingCart,
  Users,
  Cog,
  FileCode,
  Truck,
  History,
  Sparkles,
} from 'lucide-react';
import React, { useState, useEffect } from 'react';


const navLinks = [
  { href: '/dashboard', icon: Home, label: 'Dashboard' },
  { href: '/billing', icon: ShoppingCart, label: 'Billing' },
  { href: '/inventory', icon: Package, label: 'Inventory' },
  { href: '/purchase', icon: Truck, label: 'Purchase' },
  { href: '/customers', icon: Users, label: 'Customers' },
  { href: '/history', icon: History, label: 'History' },
  { href: '/reports', icon: LineChart, label: 'Reports' },
  { href: '/ai', icon: Sparkles, label: 'AI Assistant' },
  { href: '/import-export', icon: FileCode, label: 'Import/Export' },
  { href: '/settings', icon: Cog, label: 'Settings' },
];

export function AppSidebar() {
  const pathname = usePathname();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const isActive = (href: string) => isClient && pathname === href;

  return (
    <Sidebar collapsible="icon">
        <SidebarHeader>
             <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Pill className="h-5 w-5" />
                </div>
                <span className="text-lg font-semibold group-data-[collapsible=icon]:hidden">Srimona Medsoft</span>
            </div>
        </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {navLinks.map((link) => (
            <SidebarMenuItem key={link.href}>
              <Link href={link.href} className="flex">
                <SidebarMenuButton isActive={isActive(link.href)} tooltip={link.label}>
                  <link.icon />
                  <span>{link.label}</span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
      </SidebarFooter>
    </Sidebar>
  );
}
