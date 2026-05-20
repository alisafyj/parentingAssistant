import {
  formatMinutes,
  formatSolidDetail,
  formatTime,
} from './growth-format.util';

describe('growth-format.util', () => {
  it('formatMinutes under one hour', () => {
    expect(formatMinutes(45)).toBe('45分钟');
  });

  it('formatMinutes over one hour', () => {
    expect(formatMinutes(90)).toBe('1.5h');
  });

  it('formatSolidDetail with spoons', () => {
    expect(formatSolidDetail({ foodName: '南瓜泥', spoons: 2 })).toBe(
      '南瓜泥 2勺',
    );
  });

  it('formatTime pads hours and minutes', () => {
    const d = new Date(2026, 4, 20, 9, 5);
    expect(formatTime(d)).toBe('09:05');
  });
});
