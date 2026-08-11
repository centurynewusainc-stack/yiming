import { useEffect, type RefObject } from 'react'

export const animations = Object.freeze({
  fadeIn: 'animate-fade-in',
  fadeOut: 'animate-fade-out',
  slideInFromTop: 'animate-slide-in-from-top',
  slideInFromBottom: 'animate-slide-in-from-bottom',
  slideInFromLeft: 'animate-slide-in-from-left',
  slideInFromRight: 'animate-slide-in-from-right',
  scaleIn: 'animate-scale-in',
  bounce: 'animate-bounce-in',
  spin: 'animate-spin-slow',
})

const delayClasses = new Map<number, string>([
  [0, ''], [100, 'animation-delay-100'], [200, 'animation-delay-200'],
  [300, 'animation-delay-300'], [400, 'animation-delay-400'], [500, 'animation-delay-500'],
])

export const getDelayClass = (delay: number) => delayClasses.get(delay) ?? ''
export const durations = Object.freeze({ fast: 'duration-200', normal: 'duration-300', slow: 'duration-500' })
export const easings = Object.freeze({ easeIn: 'ease-in', easeOut: 'ease-out', easeInOut: 'ease-in-out', linear: 'ease-linear' })
export const combineAnimations = (...classes: string[]) => classes.filter((value) => value.length > 0).join(' ')
export const pageTransitions = Object.freeze({
  fadeIn: combineAnimations(animations.fadeIn, durations.normal, easings.easeOut),
  slideUp: combineAnimations(animations.slideInFromBottom, durations.normal, easings.easeOut),
  slideDown: combineAnimations(animations.slideInFromTop, durations.normal, easings.easeOut),
})

export const useSimpleAnimation = (elementRef: RefObject<HTMLElement | null>, animationClass: string, trigger: boolean) => {
  useEffect(() => {
    const element = elementRef.current
    if (!element) return
    element.classList.toggle(animationClass, trigger)
    return () => element.classList.remove(animationClass)
  }, [animationClass, elementRef, trigger])
}
