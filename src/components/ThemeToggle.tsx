import { Moon, Sun, Monitor } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "./ThemeProvider"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  return (
    <div className="flex items-center justify-between w-full">
      <span className="text-sm font-medium text-foreground">Theme</span>
      <div className="flex items-center border border-border rounded-md">
        <Button
          variant={theme === "light" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTheme("light")}
          className="h-8 w-8 p-0 rounded-none rounded-l-md"
        >
          <Sun className="h-4 w-4" />
          <span className="sr-only">Light theme</span>
        </Button>
        <Button
          variant={theme === "dark" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTheme("dark")}
          className="h-8 w-8 p-0 rounded-none border-x"
        >
          <Moon className="h-4 w-4" />
          <span className="sr-only">Dark theme</span>
        </Button>
        <Button
          variant={theme === "system" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTheme("system")}
          className="h-8 w-8 p-0 rounded-none rounded-r-md"
        >
          <Monitor className="h-4 w-4" />
          <span className="sr-only">System theme</span>
        </Button>
      </div>
    </div>
  )
}