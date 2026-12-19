import { BriefcaseBusiness, CodeXml, Layers, Server } from "lucide-react"

import { roles } from "@/lib/interview"

const roleIcons = new Map([
  [
    "Frontend Developer",
    {
      Icon: CodeXml,
      color:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-300",
    },
  ],
  [
    "Backend Developer",
    {
      Icon: Server,
      color: "bg-teal-50 text-teal-600 dark:bg-teal-400/15 dark:text-teal-300",
    },
  ],
  [
    "Full Stack Developer",
    {
      Icon: Layers,
      color:
        "bg-violet-50 text-violet-600 dark:bg-violet-400/15 dark:text-violet-300",
    },
  ],
  [
    "Product Manager",
    {
      Icon: BriefcaseBusiness,
      color:
        "bg-orange-50 text-orange-600 dark:bg-orange-400/15 dark:text-orange-300",
    },
  ],
])

export function RolePicker({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (name: string) => void
  disabled: boolean
}) {
  return (
    <fieldset
      disabled={disabled}
      className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
    >
      <legend className="sr-only">Choose your interview role</legend>
      {roles.map(({ name }) => {
        const { Icon, color } = roleIcons.get(name) ?? {
          Icon: BriefcaseBusiness,
          color: "bg-slate-100 text-slate-600",
        }
        return (
          <label
            key={name}
            className="relative flex cursor-pointer flex-col items-start gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-sm font-semibold shadow-xs transition-colors has-checked:border-indigo-500 has-checked:bg-indigo-50/60 has-checked:ring-1 has-checked:ring-indigo-500 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-indigo-500 has-enabled:hover:border-indigo-400 has-disabled:cursor-default sm:flex-row sm:items-center sm:gap-3 sm:p-4 dark:border-white/10 dark:bg-[#191b27] dark:has-checked:border-indigo-400 dark:has-checked:bg-indigo-500/15"
          >
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-xl sm:size-10 ${color}`}
            >
              <Icon aria-hidden="true" className="size-5" />
            </span>
            {name}
            <input
              type="radio"
              name="role"
              value={name}
              checked={value === name}
              onChange={() => onChange(name)}
              className="cursor-inherit absolute top-4 right-3 size-4 shrink-0 appearance-none rounded-full border-[1.5px] border-slate-300 checked:border-[5px] checked:border-indigo-600 checked:bg-white focus-visible:outline-none sm:static sm:ml-auto dark:border-slate-600 dark:checked:border-indigo-400"
            />
          </label>
        )
      })}
    </fieldset>
  )
}
