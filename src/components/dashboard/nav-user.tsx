"use client";

import { useFormStatus } from "react-dom";
import Link from "next/link";
import { routes } from "@/lib/routes";
import { OrganizationIdentity } from "@/components/dashboard/organization-identity";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  EllipsisVerticalIcon,
  CircleUserRoundIcon,
  LogOutIcon,
  LoaderCircleIcon,
} from "lucide-react";

/** Renders the logout submit button component. */
function LogoutSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <DropdownMenuItem asChild variant="destructive">
      <button type="submit" disabled={pending} className="w-full">
        {pending ? (
          <LoaderCircleIcon className="animate-spin" />
        ) : (
          <LogOutIcon />
        )}
        {pending ? "Logging out…" : "Log out"}
      </button>
    </DropdownMenuItem>
  );
}

/** Renders the nav user component. */
export function NavUser({
  user,
  signOutAction,
}: Readonly<{
  user: {
    name: string;
    email: string;
    logoUrl?: string | null;
  };
  signOutAction: () => Promise<void>;
}>) {
  const { isMobile } = useSidebar();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <OrganizationIdentity
                name={user.name}
                email={user.email}
                logoUrl={user.logoUrl}
                density="compact"
                className="flex-1"
              />
              <EllipsisVerticalIcon className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-md"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <OrganizationIdentity
                name={user.name}
                email={user.email}
                logoUrl={user.logoUrl}
                density="compact"
                className="px-1 py-1.5"
              />
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href={routes.dashboard.profile}>
                  <CircleUserRoundIcon />
                  Profile
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <form action={signOutAction} className="contents">
              <LogoutSubmitButton />
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
