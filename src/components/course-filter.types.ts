export const ALL_COURSES = '__all__';

export type CourseFilterProps = {
  codes: string[];
  value: string;
  onChange: (value: string) => void;
};
