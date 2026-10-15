import React, { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { User, Settings as SettingsIcon, LogOut } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import AppShell from "./chassis/AppShell";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { ShortcutHelp } from "@/components/common/ShortcutHelp";
import { Tour } from "@/components/onboarding/Tour";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export const DefaultLayout = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [showShortcutHelp, setShowShortcutHelp] = useState(false);

  useEffect(() => {
    const handleAuthExpired = () => {
      navigate("/auth/login", { replace: true });
    };

    window.addEventListener("auth:expired", handleAuthExpired);
    return () => {
      window.removeEventListener("auth:expired", handleAuthExpired);
    };
  }, [navigate]);

  useKeyboardShortcuts({ onShowHelp: () => setShowShortcutHelp(true) });

  const userInfo = useAuthStore((state) => state.userInfo);
  const logout = useAuthStore((state) => state.logout);

  const userInitials = React.useMemo(() => {
    const name = userInfo?.realName || userInfo?.username || "U";
    return name.slice(0, 2).toUpperCase();
  }, [userInfo]);

  const handleUserMenuClick = async (key: string) => {
    if (key === "logout") {
      const result = await logout();
      if (result.success) {
        navigate("/auth/login");
      }
    } else if (key === "profile") {
      navigate("/user");
    } else if (key === "settings") {
      navigate("/settings");
    }
  };

  return (
    <AppShell
      showProjectStrip={false}
      topbarActions={
        <UserMenu
          userInfo={userInfo}
          userInitials={userInitials}
          onMenuClick={handleUserMenuClick}
          t={t}
        />
      }
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 flex flex-col"
        >
          <Outlet />
        </motion.div>
      </AnimatePresence>

      <ShortcutHelp
        open={showShortcutHelp}
        onOpenChange={setShowShortcutHelp}
      />
      <Tour />
    </AppShell>
  );
};

export const UserMenu = ({
  userInfo,
  userInitials,
  onMenuClick,
  t,
}: {
  userInfo: typeof useAuthStore.getState.prototype.userInfo;
  userInitials: string;
  onMenuClick: (key: string) => void;
  t: (key: string) => string;
}) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center justify-center bg-transparent border-none p-0 cursor-pointer rounded-full hover:opacity-80 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 focus-visible:outline-offset-2"
          aria-haspopup="true"
          aria-label="User Menu"
        >
          <Avatar className="w-8 h-8 border border-zinc-800">
            {userInfo?.avatar && (
              <AvatarImage
                src={userInfo.avatar}
                alt={userInfo.realName || userInfo.username}
              />
            )}
            <AvatarFallback className="bg-indigo-600 text-white font-semibold text-xs select-none">
              {userInitials}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-48 bg-zinc-950 border border-zinc-800 text-zinc-100"
      >
        <DropdownMenuItem
          onClick={() => onMenuClick("profile")}
          className="flex items-center gap-2 cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900"
        >
          <User size={14} className="text-zinc-400" />
          <span>{t("layout.userMenu.profile")}</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onMenuClick("settings")}
          className="flex items-center gap-2 cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900"
        >
          <SettingsIcon size={14} className="text-zinc-400" />
          <span>{t("layout.systemConfig")}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-zinc-850" />
        <DropdownMenuItem
          onClick={() => onMenuClick("logout")}
          className="flex items-center gap-2 cursor-pointer text-red-400 hover:text-red-300 hover:bg-zinc-900 focus:bg-zinc-900"
        >
          <LogOut size={14} />
          <span>{t("layout.userMenu.logout")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
