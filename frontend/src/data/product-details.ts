/**
 * Временные (моковые) данные для страницы товара: ноты и стойкость.
 * Когда появятся поля в БД/API, достаточно заменить getProductDetails
 * на данные из ответа `/products/:id` — компоненты менять не придётся.
 */

export type Longevity = "low" | "medium" | "high";

export interface FragranceNotes {
  top: string[];
  heart: string[];
  base: string[];
}

export interface ProductDetails {
  notes: FragranceNotes;
  longevity: Longevity;
}

export const LONGEVITY_INFO: Record<
  Longevity,
  { label: string; hours: string; level: 1 | 2 | 3 }
> = {
  low: { label: "Низкая", hours: "до 3 часов", level: 1 },
  medium: { label: "Средняя", hours: "4–6 часов", level: 2 },
  high: { label: "Высокая", hours: "8+ часов", level: 3 },
};

const MOCK_DETAILS: Record<number, ProductDetails> = {
  1: {
    notes: {
      top: ["Груша", "Розовый перец"],
      heart: ["Роза", "Ладан", "Шафран"],
      base: ["Амбра", "Сандал", "Ваниль"],
    },
    longevity: "high",
  },
  2: {
    notes: {
      top: ["Бергамот", "Кардамон"],
      heart: ["Ладан", "Жасмин"],
      base: ["Уд", "Ветивер", "Мускус"],
    },
    longevity: "high",
  },
  3: {
    notes: {
      top: ["Альдегиды", "Груша"],
      heart: ["Ирис", "Пион"],
      base: ["Мускус", "Кашемировое дерево"],
    },
    longevity: "medium",
  },
  4: {
    notes: {
      top: ["Бергамот", "Мандарин"],
      heart: ["Роза", "Фиалка"],
      base: ["Мускус", "Кашемир", "Амбра"],
    },
    longevity: "medium",
  },
  5: {
    notes: {
      top: ["Грейпфрут", "Айва"],
      heart: ["Жасмин", "Гиацинт"],
      base: ["Белый мускус", "Ирис", "Ветивер"],
    },
    longevity: "low",
  },
};

/** Набор шаблонов для товаров, у которых ещё нет своих моков. */
const FALLBACKS: ProductDetails[] = [
  {
    notes: {
      top: ["Бергамот", "Лимон"],
      heart: ["Нероли", "Жасмин"],
      base: ["Мускус", "Кедр"],
    },
    longevity: "low",
  },
  {
    notes: {
      top: ["Розовый перец", "Мандарин"],
      heart: ["Роза", "Пачули"],
      base: ["Ваниль", "Амбра"],
    },
    longevity: "medium",
  },
  {
    notes: {
      top: ["Шафран", "Кардамон"],
      heart: ["Уд", "Ладан"],
      base: ["Сандал", "Кожа", "Амбра"],
    },
    longevity: "high",
  },
];

export function getProductDetails(productId: number): ProductDetails {
  return (
    MOCK_DETAILS[productId] ?? FALLBACKS[Math.abs(productId) % FALLBACKS.length]
  );
}
