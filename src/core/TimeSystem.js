export class TimeSystem {
  constructor(dayMinutes = 12, startHour = 8.5) {
    this.dayMinutes = dayMinutes;
    this.hours = startHour;
    this.speed = 1;
    this.day = 1;
  }

  advance(dt) {
    const dh = (dt * this.speed * 24) / (this.dayMinutes * 60);
    this.hours += dh;
    if (this.hours >= 24) {
      this.hours -= 24;
      this.day++;
    }
  }

  nightFactor() {
    const h = this.hours;
    let n = 0;
    if (h >= 21 || h < 5) n = 1;
    else if (h >= 19 && h < 21) n = (h - 19) / 2;
    else if (h >= 5 && h < 7) n = 1 - (h - 5) / 2;
    return n;
  }

  sunElev() {
    return Math.sin(((this.hours - 6) / 12) * Math.PI);
  }

  isNight() {
    return this.nightFactor() > 0.5;
  }
}
