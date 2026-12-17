import { motion, type HTMLMotionProps } from 'framer-motion'
import { forwardRef } from 'react'
import { buzz } from '../../lib/haptics'

type Props = HTMLMotionProps<'button'> & {
  /** How far the button shrinks while pressed (1 = not at all). */
  pressScale?: number
}

/** A button with springy tap feedback. Use it for everything tappable. */
export const Pressable = forwardRef<HTMLButtonElement, Props>(function Pressable(
  { pressScale = 0.96, type = 'button', onClick, ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      whileTap={{ scale: pressScale }}
      transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      onClick={(e) => {
        buzz()
        onClick?.(e)
      }}
      {...rest}
    />
  )
})
