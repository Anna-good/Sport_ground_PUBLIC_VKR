from dataclasses import dataclass, replace
from datetime import date, timedelta
from typing import Collection


patternsConstant = {
    "horizontal_push": "Горизонтальный жим", "vertical_push": "Вертикальный жим",
    "horizontal_pull": "Горизонтальная тяга", "vertical_pull": "Вертикальная тяга",
    "knee": "Упражнение с доминированием коленного сустава",
    "hip": "Упражнение с доминированием тазобедренного сустава",
    "core": "Упражнение на мышцы кора", "balance": "Равновесие", "cardio": "Циклическая нагрузка",
}
upperConstant = ("vertical_pull", "horizontal_push", "horizontal_pull", "vertical_push", "core")
lower = ("knee", "hip", "core")
fullA = ("vertical_pull", "horizontal_push", "knee", "hip", "core")
fullB = ("vertical_pull", "horizontal_pull", "hip", "knee", "vertical_push", "core")
warmupSeconds = 300
seniorAge = 65

# sets_min, sets_max, reps_min, reps_max, rest_min, rest_max
doses = {
    "weight_loss": ((2, 2, 12, 15, 45, 60), (3, 3, 12, 15, 45, 60)),
    "strength": ((2, 2, 8, 12, 90, 120), (3, 4, 6, 12, 90, 120)),
    "maintenance": ((2, 2, 10, 15, 60, 90), (3, 3, 10, 15, 60, 90)),
    "wellness": ((1, 2, 10, 15, 60, 90), (2, 2, 10, 15, 60, 90)),
}
priorityMuscles = {
    "weight_loss": {"ноги", "ягодицы", "квадрицепсы"},
    "strength": {"спина", "грудь", "плечевой пояс", "квадрицепсы", "ягодицы"},
    "maintenance": set(),
    "wellness": {"баланс", "кор", "ягодицы"},
}
equipmentGroups = {"parallel_bars": {"double_parallel_bars"}}


@dataclass(frozen=True)
class Exercise:
    id: str
    name: str
    pattern: str
    difficulty: int
    unit: str
    tempoSeconds: int
    easierId: str | None
    equipment: frozenset[str]
    restrictions: frozenset[str]
    muscles: frozenset[str]
    active: bool = True


@dataclass(frozen=True)
class Prescription:
    exercise: Exercise
    sets: int
    targetMin: int
    targetMax: int
    restSeconds: int

    @property
    def seconds(self):
        duration = self.targetMax if self.exercise.unit == "seconds" else self.targetMax * self.exercise.tempoSeconds
        return self.sets * duration + (self.sets - 1) * self.restSeconds


def difficultyLimit(profile, today):
    upper = min(profile["fitness_level"], 2) if profile["goal"] == "wellness" else profile["fitness_level"]
    return max(1, upper - int(today.year - profile["birth_year"] >= seniorAge))


def compatible(exercise: Exercise, equipment: Collection[str], exclusions: Collection[str], level: int):
    return (
        exercise.active
        and exercise.difficulty <= level
        and not exercise.restrictions.intersection(exclusions)
        and all(code in equipment or equipmentGroups.get(code, set()).intersection(equipment)
                for code in exercise.equipment)
    )


def rankCandidates(exercises, pattern, equipment, exclusions, level, goal, previous=(), *, unit=None):
    samePattern = [ex for ex in exercises if ex.pattern == pattern and (unit is None or ex.unit == unit)]
    eligible = [ex for ex in samePattern if compatible(ex, equipment, exclusions, level)]
    byId = {ex.id: ex for ex in samePattern}
    easierIds = set()
    for ex in samePattern:
        if ex.difficulty <= level:
            continue
        seen = {ex.id}
        candidate = byId.get(ex.easierId)
        while candidate and candidate.id not in seen:
            easierIds.add(candidate.id)
            seen.add(candidate.id)
            candidate = byId.get(candidate.easierId)

    def score(ex):
        return (
            6 * (level - ex.difficulty)
            - 3 * bool(ex.muscles.intersection(priorityMuscles[goal]))
            + 4 * (ex.id in previous)
            - 1 * (ex.id in easierIds),
            ex.id,
        )

    return sorted(eligible, key=score)


def prescribe(exercise, goal, level, week):
    minimum, maximum, lo, hi, restLo, restHi = doses[goal][level >= 3]
    sets = minimum if week < 3 else maximum
    if week == 4:
        sets = max(1, maximum - 1)
    rest = restHi if level >= 3 else restLo
    if exercise.pattern == "cardio":
        values = (600, 720, 900, 600) if goal == "weight_loss" else (300, 360, 420, 300)
        return Prescription(exercise, 1, values[week - 1], values[week - 1], 0)
    if exercise.unit == "seconds":
        lo, hi = (15, 25) if level <= 2 else (20, 40)
    target = (lo, (lo + hi) // 2, hi, lo)[week - 1]
    return Prescription(exercise, sets, target, min(hi, target + (2 if exercise.unit == "reps" else 5)), rest)


def duration(items):
    return warmupSeconds + sum(item.seconds for item in items)


def fitDuration(items, limit, required):
    items = list(items)
    warnings = []
    while duration(items) > limit:
        removable = [index for index, item in enumerate(items) if item.exercise.pattern not in required]
        if len(items) > 1 and removable:
            item = items.pop(removable[-1])
            warnings.append(f"{patternsConstant[item.exercise.pattern]}: слот убран, чтобы уложиться во время.")
            continue

        reducible = next((i for i in range(len(items) - 1, -1, -1) if items[i].sets > 1), None)
        if reducible is not None:
            items[reducible] = replace(items[reducible], sets=items[reducible].sets - 1)
            continue

        item = items.pop()
        warnings.append(f"{patternsConstant[item.exercise.pattern]}: не помещается в выбранное время.")
    return items, warnings


def template(goal, frequency, ordinal):
    if frequency < 3:
        title, patterns = "Всё тело", fullA
    elif frequency == 3:
        title, patterns = ("Всё тело · А", fullA) if ordinal % 2 == 0 else ("Всё тело · Б", fullB)
    elif goal == "weight_loss" and ordinal % frequency == frequency - 1:
        title, patterns = "Циклическая нагрузка", ()
    else:
        splitIndex = ordinal - (ordinal // frequency if goal == "weight_loss" else 0)
        title, patterns = ("Верх тела", upperConstant) if splitIndex % 2 == 0 else ("Низ тела", lower)

    required = ()
    if goal == "wellness":
        patterns = (*patterns, "balance")
        required += ("balance",)
    if goal == "weight_loss":
        patterns = (*patterns, "cardio")
        required += ("cardio",)
    return title, patterns, required


def buildProgram(profile, exercises, equipment, today: date):
    level = difficultyLimit(profile, today)
    frequency = profile["sessions_per_week"]
    previous = set()
    sessions = []
    for week in range(1, 5):
        for index in range(frequency):
            day = 1 + (index * 7) // frequency
            title, patterns, required = template(profile["goal"], frequency, (week - 1) * frequency + index)
            items, warnings, missing = [], [], []
            for pattern in patterns:
                candidates = rankCandidates(exercises, pattern, equipment, profile["exclusions"], level,
                                             profile["goal"], previous)
                if candidates:
                    items.append(prescribe(candidates[0], profile["goal"], profile["fitness_level"], week))
                else:
                    missing.append(pattern)
                    warnings.append(f"{patternsConstant[pattern]}: на площадке нет подходящего упражнения.")
            items, removed = fitDuration(items, profile["session_minutes"] * 60, required)
            previous = {item.exercise.id for item in items}
            sessions.append(dict(week=week, day=day, scheduled_on=today + timedelta(days=(week - 1)*7+day-1),
                                 title=title, items=items, warnings=warnings+removed, missing=missing,
                                 estimated_seconds=duration(items)))
    return sessions
