import {
  foodImagePublicUrl,
  isFoodImagePublicUrl,
  resolveFoodImageForImport,
} from './food-media.util';
import { FoodCategory } from '../modules/nutrition/enums/food-category.enum';

describe('foodImagePublicUrl', () => {
  it('按分类目录生成 JPG 公网路径', () => {
    expect(foodImagePublicUrl('food_cheese_soft', FoodCategory.DAIRY)).toBe(
      '/assets/content/foods/dairy/food_cheese_soft.jpg',
    );
  });
});

describe('isFoodImagePublicUrl', () => {
  it('识别分类目录路径', () => {
    expect(
      isFoodImagePublicUrl('/assets/content/foods/grain/food_iron_rice_cereal.jpg'),
    ).toBe(true);
  });
});

describe('resolveFoodImageForImport', () => {
  it('无本地文件时回退内容包 imageUrl', () => {
    const url = resolveFoodImageForImport(
      {
        code: 'food_cheese_soft',
        category: FoodCategory.DAIRY,
        imageUrl: '/assets/content/foods/dairy/food_cheese_soft.jpg',
      },
      '/tmp/empty-repo',
    );
    expect(url).toBe('/assets/content/foods/dairy/food_cheese_soft.jpg');
  });
});
