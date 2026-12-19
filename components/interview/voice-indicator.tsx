import { LoaderCircle, Mic, type LucideIcon } from "lucide-react"

import styles from "./voice-indicator.module.css"

function SoundWaves() {
  return (
    <svg
      viewBox="0 0 680 180"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full"
      fill="none"
    >
      <defs>
        <linearGradient id="voice-wave">
          <stop stopColor="#7786ff" stopOpacity=".06" />
          <stop offset=".28" stopColor="#7786ff" />
          <stop offset=".7" stopColor="#ac78ff" />
          <stop offset="1" stopColor="#ac78ff" stopOpacity=".06" />
        </linearGradient>
      </defs>
      <g stroke="url(#voice-wave)" strokeWidth=".85" strokeOpacity=".43">
        {Array.from({ length: 22 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${92 - i}
              C90 ${26 + i * 3}, 115 ${180 - i * 6}, 204 ${84 + i}
              S280 ${4 + i * 7}, 340 90
              S430 ${188 - i * 7}, 500 ${85 - i}
              S610 ${30 + i * 6}, 680 ${96 - i}`}
          />
        ))}
      </g>
    </svg>
  )
}

export function VoiceIndicator({
  speaking,
  listening,
  busy,
  error: ErrorIcon,
}: {
  speaking: boolean
  listening: boolean
  busy: boolean
  error?: LucideIcon
}) {
  return (
    <div
      aria-hidden="true"
      className="relative grid h-40 w-full place-items-center sm:h-50"
    >
      <SoundWaves />
      <div
        className={styles.orb}
        data-speaking={speaking}
        data-listening={listening}
      >
        {ErrorIcon ? (
          <ErrorIcon className="size-12" />
        ) : busy ? (
          <LoaderCircle className="size-12 motion-safe:animate-spin" />
        ) : listening ? (
          <Mic className="size-12" />
        ) : (
          <div className="flex h-1/2 items-center gap-1.5">
            {[22, 46, 78, 52, 94, 62, 36, 19].map((height, index) => (
              <span
                key={index}
                className="w-1 rounded-full bg-white sm:w-[5px]"
                style={{
                  height: `${height}%`,
                  animationDelay: `${-index * 0.19}s`,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
