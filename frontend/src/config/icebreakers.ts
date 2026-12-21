/** Ice-breaker questions for the chat, matched by keyword in the category name. The first match wins. */
const byKeyword = [
  { keywords: ['café', 'coffee'], question: 'What\'s your go-to coffee order? ☕' },
  { keywords: ['food', 'lunch'], question: 'What\'s your favourite comfort food? 🍽️' },
  { keywords: ['sport', 'exercise'], question: 'What sport did you love as a kid?' },
  { keywords: ['game'], question: 'What game could you play forever?' },
  { keywords: ['study'], question: 'What are you studying right now? 📚' },
  { keywords: ['explor', 'town'], question: 'What\'s the best place you\'ve found around here? 🗺️' },
]

const fallback = 'What are you looking forward to this week?'

export function iceBreakerFor(category: string): string {
  const name = category.toLowerCase()
  return byKeyword.find((entry) => entry.keywords.some((k) => name.includes(k)))?.question ?? fallback
}
