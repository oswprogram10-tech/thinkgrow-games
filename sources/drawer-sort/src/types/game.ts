// src/types/game.ts

export type MatterState = 'solid' | 'liquid' | 'gas';

export type HintMotion = 'rigid_knock' | 'liquid_slosh' | 'gas_float' | 'paper_flutter' | 'metal_clink';

export interface ItemData {
  item_id: string;
  name: string;
  tag: string;         // 'solid', 'liquid', 'gas', 'magnetic', 'noun', 'verb', 'length', etc.
  sub_tag?: string;     // 'wood', 'drink', 'iron', 'red', etc.
  size_value: number;   // 1 to 7, drawn size (pencil length, bead number)
  color?: string;       // HEX colour of the drawing
  shape?: string;       // for math shapes
  hint_motion: HintMotion;
  hint_text: string;
  init_rotation?: number;     // tilt on the workbench in degrees (drawn at 40%, so -15..15 becomes -6..6)
  custom_icon?: string;       // graphic renderer key
}

export interface ContainerSlotData {
  slot_id: string;
  label: string;
  sub_label?: string;
  accept_tags: string[];     // tags accepted for primary rule
  capacity: number;
  theme?: 'wood' | 'tray' | 'glass' | 'binder' | 'shelf' | 'box' | 'locker';
}

export interface RuleCriteria {
  rule_id: string;
  rule_name: string;
  type: 'category' | 'sequence' | 'special';
  target_property?: 'tag' | 'sub_tag' | 'size_value' | 'color' | 'custom';
  sequence_order?: 'asc' | 'desc';
  clear_message: string;
  concept_summary: string;
}

export interface StageData {
  stage_id: string;
  chapter_id: string;
  stage_title: string;
  subject: '과학' | '국어' | '수학' | '통합';
  theme_space: string;
  description: string;
  guide_question: string;
  containers: ContainerSlotData[];
  items: ItemData[];
  primary_rule: RuleCriteria;
  /** A question for after the clear: another way to sort the same things. Not scored. */
  think_more?: string;
  cat_gimmick_interval?: number; // seconds
}

/** Where an item is: on the workbench (slot_id null) or in slot `slot_index` of a drawer. */
export interface PlacedItemState {
  item_id: string;
  slot_id: string | null;
  slot_index: number | null;
  is_snapped: boolean;
}

export interface EvaluationResult {
  starsEarned: 1 | 2;
  wrongDrops: number;
  /** Every stage of this run is cleared (the card then offers to send the result). */
  allCleared: boolean;
}

export type CatActionState = 'IDLE' | 'WARNING' | 'SWIPE_IN' | 'SWIPE_OUT' | 'SCARED_OFF';
