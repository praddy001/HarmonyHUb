export interface User {
  id: string;
  full_name: string;
  email: string;
  role: 'student' | 'admin';
  is_email_verified: boolean;
  is_active: boolean;
  created_at: string | null;
}

export interface ModuleItem {
  id: string;
  title: string;
  slug: string;
  unit: string;
  description: string;
  display_order: number;
  published: boolean;
  topic_count?: number;
  quiz_count?: number;
  progress?: number;
  completed?: boolean;
  user_progress?: {
    progress: number;
    completed: boolean;
  };
}

export interface ActivityItem {
  id: string;
  topic_id: string;
  title: string;
  activity_type: string;
  instructions: string;
  content: Record<string, unknown>;
  published: boolean;
  completed?: boolean;
}

export interface TopicItem {
  id: string;
  module_id: string;
  title: string;
  content: string;
  display_order: number;
  published: boolean;
  completed?: boolean;
  activities: ActivityItem[];
}

export interface QuizQuestionItem {
  id: string;
  quiz_id: string;
  question: string;
  question_type: string;
  options: string[];
  display_order: number;
  correct_answer?: string;
  explanation?: string;
}

export interface QuizItem {
  id: string;
  module_id: string;
  title: string;
  description: string;
  quiz_type: string;
  published: boolean;
  question_count: number;
  questions?: QuizQuestionItem[];
  latest_attempt?: QuizAttemptItem | null;
}

export interface QuizAttemptItem {
  id: string;
  quiz_id: string;
  answers: Record<string, string>;
  score: number;
  total_questions: number;
  percentage: number;
  completed: boolean;
  completed_at: string;
}

export interface QuizReviewItem {
  question_id: string;
  question: string;
  selected_answer: string;
  correct_answer: string;
  is_correct: boolean;
  explanation: string;
}

export interface AssessmentDimension {
  id: string;
  module_id: string;
  name: string;
  description: string;
  scoring_guidance: string;
}

export interface PersonalityOptionItem {
  id: string;
  question_id: string;
  option_text: string;
  scoring_weights?: Record<string, number>;
}

export interface PersonalityQuestionItem {
  id: string;
  assessment_id: string;
  scenario: string;
  question: string;
  display_order: number;
  options: PersonalityOptionItem[];
}

export interface PersonalityAssessmentItem {
  id: string;
  module_id: string;
  title: string;
  description: string;
  version: number;
  published: boolean;
  question_count: number;
  questions?: PersonalityQuestionItem[];
  completed?: boolean;
}

export interface PersonalityResultItem {
  id: string;
  assessment_id: string;
  attempt_id: string;
  dimension_scores: Record<string, number>;
  strengths: Array<{ dimension: string; score: number; insight: string }>;
  growth_areas: Array<{ dimension: string; score: number; suggestion: string }>;
  personalized_summary: string;
  recommended_actions: Array<{ type: string; title: string; description: string }>;
  reflection_note: string | null;
  scoring_version: number;
  created_at: string;
}

export interface OverallHarmonyProfile {
  completed_modules: number;
  total_modules: number;
  is_complete: boolean;
  overall_summary: string;
  combined_dimensions: Record<string, number>;
  top_strengths: Array<{ dimension: string; score: number; insight: string }>;
  growth_areas: Array<{ dimension: string; score: number; suggestion: string }>;
  module_profiles: Array<{
    module_id: string;
    module_title: string;
    module_slug: string;
    unit: string;
    assessment_id: string | null;
    assessment_title: string | null;
    completed: boolean;
    result: PersonalityResultItem | null;
  }>;
  safeguard_notice: string;
}

export interface ReflectionItem {
  id: string;
  module_id: string | null;
  activity_id: string | null;
  title: string;
  response: string;
  created_at: string;
  updated_at: string;
}

export interface ScenarioActionOption {
  id: string;
  label: string;
  consequence_hint: string;
}

export interface ScenarioItem {
  id: string;
  module_id: string | null;
  title: string;
  situation: string;
  stakeholders: string[];
  values: string[];
  possible_actions: ScenarioActionOption[];
  educational_guidance: string;
  published: boolean;
  completed?: boolean;
}

export interface ScenarioAttemptItem {
  id: string;
  scenario_id: string;
  response: {
    problem_identification: string;
    stakeholders_identified: string[];
    values_identified: string[];
    chosen_action: string;
    consequence_analysis: string;
  };
  reflection: string;
  completed: boolean;
  created_at: string;
}

export interface AIConversationItem {
  id: string;
  title: string;
  created_at: string;
  messages?: Array<{
    id: string;
    role: 'user' | 'assistant';
    message: string;
    created_at: string;
  }>;
}

export interface BadgeItem {
  key: string;
  name: string;
  description: string;
  earned: boolean;
  earned_at: string | null;
}

export interface StudentDashboardData {
  user: User;
  overall_progress: number;
  modules: ModuleItem[];
  recent_topics: Array<{
    topic_id: string;
    topic_title: string;
    module_id: string;
    module_title: string;
    completed_at: string;
  }>;
  quiz_results: Array<QuizAttemptItem & { quiz_title: string; module_id: string }>;
  scenarios: { completed: number; total: number };
  reflection_count: number;
  assessments_completed: number;
  learning_streak: number;
  badges: BadgeItem[];
  recommended_next: {
    type: string;
    title: string;
    description: string;
    target_path: string;
  };
}
