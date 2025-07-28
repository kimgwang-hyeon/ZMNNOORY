export interface Video {
  id: number;
  participation_id: number;
  title: string;
  desc?: string;
  thumbnail: string;
  url: string;
  is_public: boolean;
}

export interface Game {
  id: number,
  title: string,
  desc: string,
  explain: string,
  difficulty: string,
  point: number,
  thumbnail: string,
  require_data_type: string,
  created_at: string,
  updated_at: string
}

export interface Product {
  id: number,
  title: string,
  category: string,
  price: number,
  thumbnail: string,
  Field1: string,
  Field2: string,
}