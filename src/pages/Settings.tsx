import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage, languageNames, type Language } from "@/contexts/LanguageContext";
import {
  User,
  Bell,
  Shield,
  HelpCircle,
  LogOut,
  ChevronRight,
  Moon,
  Smartphone,
  Mail,
  Globe,
  Check,
} from "lucide-react";

export default function Settings() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [languageDialogOpen, setLanguageDialogOpen] = useState(false);

  const initials = profile?.full_name?.split(" ").map((n: string) => n[0]).join("").toUpperCase() || "P";

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success(t("common.success"));
    navigate("/auth");
  };

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    setLanguageDialogOpen(false);
    toast.success(
      lang === "en"
        ? "Language changed to English"
        : lang === "hi"
          ? "भाषा हिंदी में बदली गई"
          : "भाषा मराठी मध्ये बदलली"
    );
  };

  const settingsGroups = [
    {
      title: t("settings.profile"),
      items: [
        { icon: User, label: t("settings.editProfile"), action: "navigate" },
        { icon: Shield, label: "Privacy & Security", action: "navigate" },
      ],
    },
    {
      title: t("settings.language"),
      items: [
        {
          icon: Globe,
          label: t("settings.selectLanguage"),
          action: "language",
          value: languageNames[language]
        },
      ],
    },
    {
      title: t("settings.notifications"),
      items: [
        { icon: Bell, label: t("settings.pushNotifications"), action: "toggle", enabled: true },
        { icon: Mail, label: t("settings.emailAlerts"), action: "toggle", enabled: true },
        { icon: Smartphone, label: "SMS Alerts", action: "toggle", enabled: false },
      ],
    },
    {
      title: "Preferences",
      items: [
        { icon: Moon, label: t("settings.darkMode"), action: "toggle", enabled: false },
      ],
    },
    {
      title: t("settings.help"),
      items: [
        { icon: HelpCircle, label: "Help & FAQ", action: "navigate" },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-surface">
      <PageHeader title={t("settings.title")} showBack />

      <div className="px-4 pb-8 space-y-6">
        {/* Profile card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl p-5 shadow-card"
        >
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16 border-2 border-primary/20">
              <AvatarImage src={profile?.avatar_url ?? undefined} />
              <AvatarFallback className="bg-gradient-primary text-white text-lg font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="font-bold font-display text-lg">{profile?.full_name || "Parent"}</h3>
              <p className="text-sm text-muted-foreground">
                {profile?.email}
              </p>
            </div>
            <Button variant="ghost" size="icon" className="text-primary">
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </motion.div>

        {/* Settings groups */}
        {settingsGroups.map((group, groupIndex) => (
          <motion.div
            key={group.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + groupIndex * 0.05 }}
            className="bg-card rounded-2xl shadow-card overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-border">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                {group.title}
              </h3>
            </div>

            <div className="divide-y divide-border">
              {group.items.map((item, itemIndex) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + groupIndex * 0.05 + itemIndex * 0.03 }}
                    className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => {
                      if (item.action === "language") {
                        setLanguageDialogOpen(true);
                      }
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <span className="font-medium">{item.label}</span>
                        {item.action === "language" && item.value && (
                          <p className="text-xs text-muted-foreground">{item.value}</p>
                        )}
                      </div>
                    </div>

                    {item.action === "toggle" ? (
                      <Switch defaultChecked={item.enabled} />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-muted-foreground" />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        ))}

        {/* Logout button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full h-14 rounded-xl border-2 border-destructive/20 text-destructive hover:bg-destructive/5 hover:border-destructive/40"
          >
            <LogOut className="w-5 h-5 mr-2" />
            {t("settings.logout")}
          </Button>
        </motion.div>

        {/* App info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center py-4"
        >
          <p className="text-xs text-muted-foreground">Parent Portal v1.0.0</p>
          <p className="text-xs text-muted-foreground mt-1">
            Powered by AI • Built with ❤️
          </p>
        </motion.div>
      </div>

      {/* Language Selection Dialog */}
      <Dialog open={languageDialogOpen} onOpenChange={setLanguageDialogOpen}>
        <DialogContent className="max-w-[320px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-center font-display">
              {t("settings.selectLanguage")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 mt-4">
            {(Object.entries(languageNames) as [Language, string][]).map(([code, name]) => (
              <button
                key={code}
                onClick={() => handleLanguageChange(code)}
                className={`w-full flex items-center justify-between p-4 rounded-xl transition-colors ${language === code
                    ? "bg-primary/10 border-2 border-primary"
                    : "bg-muted/50 hover:bg-muted border-2 border-transparent"
                  }`}
              >
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-primary" />
                  <span className="font-medium text-lg">{name}</span>
                </div>
                {language === code && (
                  <Check className="w-5 h-5 text-primary" />
                )}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
