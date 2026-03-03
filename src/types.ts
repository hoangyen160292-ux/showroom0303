export interface Department {
  id: number;
  name: string;
}

export interface Guide {
  id: number;
  name: string;
  department: string;
}

export interface Booking {
  id: number;
  applicant_name: string;
  applicant_dept: string;
  cost_dept: string;
  visitor_unit: string;
  visit_date: string;
  visit_time: string;
  visitor_count: number;
  accompanying_person: string;
  guide_id: number;
  guide_name?: string;
  created_at: string;
}
