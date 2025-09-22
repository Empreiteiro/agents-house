import { Moon, Sun, Monitor } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "./ThemeProvider"
import { useLanguage } from "@/contexts/LanguageContext"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const { t } = useLanguage()

  return (
    <div className="flex items-center justify-between w-full">
      <span className="text-sm font-medium text-foreground">{t('theme')}</span>
      <div className="flex items-center border border-border rounded-md">
        <Button
          variant={theme === "light" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTheme("light")}
          className="h-8 w-8 p-0 rounded-none rounded-l-md"
        >
          <Sun className="h-4 w-4" />
          <span className="sr-only">{t('lightTheme')}</span>
        </Button>
        <Button
          variant={theme === "dark" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTheme("dark")}
          className="h-8 w-8 p-0 rounded-none border-x"
        >
          <Moon className="h-4 w-4" />
          <span className="sr-only">{t('darkTheme')}</span>
        </Button>
        <Button
          variant={theme === "system" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTheme("system")}
          className="h-8 w-8 p-0 rounded-none rounded-r-md"
        >
          <Monitor className="h-4 w-4" />
          <span className="sr-only">{t('systemTheme')}</span>
        </Button>
      </div>
    </div>
  )
}