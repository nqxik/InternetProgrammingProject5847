export type CarType = 'Sedan' | 'SUV' | 'Hatchback' | 'Coupe' | 'Wagon' | 'Truck' | 'Sport';

export interface Car {
  id: string;
  brand: string;
  model: string;
  type: CarType;

  price: number;
  horsepower: number;
  topSpeed: number;

  imageUrl: string;
  extras: string[];

  year?: number;
  drivetrain?: string;
  transmission?: string;
  torqueNm?: number;
  zeroTo100?: number;
  description?: string;
}
