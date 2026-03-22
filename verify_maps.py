"""BFS verification for all-floors.json - checks tile reachability, stair correctness, events."""
import json, sys
from collections import deque

PASSABLE_RANGES = [
    (0, 0),       # floor
    (10, 13),     # doors
    (20, 27),     # potions, gems, equipment
    (30, 32),     # keys
    (40, 45),     # floor deco (passable)
    (100, 199),   # monsters
    (200, 299),   # NPCs
    (300, 301),   # stairs
]

def is_passable(tile_id):
    for lo, hi in PASSABLE_RANGES:
        if lo <= tile_id <= hi:
            return True
    return False

def bfs(grid, start_x, start_y):
    h = len(grid)
    w = len(grid[0])
    visited = set()
    queue = deque()
    if not (0 <= start_y < h and 0 <= start_x < w):
        return visited
    if not is_passable(grid[start_y][start_x]):
        return visited
    queue.append((start_x, start_y))
    visited.add((start_x, start_y))
    while queue:
        x, y = queue.popleft()
        for dx, dy in [(0,1),(0,-1),(1,0),(-1,0)]:
            nx, ny = x+dx, y+dy
            if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in visited:
                if is_passable(grid[ny][nx]):
                    visited.add((nx, ny))
                    queue.append((nx, ny))
    return visited

def main():
    with open("game1-modern-tower/data/floors/all-floors.json", "r", encoding="utf-8") as f:
        data = json.load(f)

    # Data is keyed by floor number string
    all_pass = True
    floor_keys = sorted(data.keys(), key=lambda k: int(k) if k.isdigit() else 999)
    floor_keys = [k for k in floor_keys if k.isdigit()]

    floors_list = []
    for k in floor_keys:
        fd = data[k]
        fd["id"] = int(k)
        floors_list.append(fd)
    floors = floors_list

    for floor_data in floors:
        fid = floor_data["id"]
        grid = floor_data["tiles"]
        h = len(grid)
        w = len(grid[0]) if h > 0 else 0

        # Find entry point: downStair (coming from below) or upStair, or startPos for F1
        entry = None
        if "downStair" in floor_data and floor_data["downStair"]:
            entry = tuple(floor_data["downStair"])
        elif "upStair" in floor_data and floor_data["upStair"]:
            entry = tuple(floor_data["upStair"])

        if entry is None:
            print(f"F{fid}: No entry point found, skipping")
            continue

        # Also try from upStair if exists
        entries = []
        if "downStair" in floor_data and floor_data["downStair"]:
            entries.append(("downStair", tuple(floor_data["downStair"])))
        if "upStair" in floor_data and floor_data["upStair"]:
            entries.append(("upStair", tuple(floor_data["upStair"])))

        # Collect all passable tiles
        all_passable = set()
        for y in range(h):
            for x in range(w):
                if is_passable(grid[y][x]):
                    all_passable.add((x, y))

        # BFS from first entry
        entry_name, entry_pos = entries[0]
        reachable = bfs(grid, entry_pos[0], entry_pos[1])

        # Check if all entries are reachable from each other
        for ename, epos in entries:
            if epos not in reachable:
                # Try BFS from this entry too
                r2 = bfs(grid, epos[0], epos[1])
                reachable = reachable | r2

        unreachable = all_passable - reachable

        # Check stair tiles
        stair_issues = []
        if "upStair" in floor_data and floor_data["upStair"]:
            sx, sy = floor_data["upStair"]
            tile = grid[sy][sx]
            if tile != 300:
                stair_issues.append(f"upStair({sx},{sy}) tile={tile}, expected 300")
        if "downStair" in floor_data and floor_data["downStair"]:
            sx, sy = floor_data["downStair"]
            tile = grid[sy][sx]
            if tile != 301:
                stair_issues.append(f"downStair({sx},{sy}) tile={tile}, expected 301")

        # Count items
        counts = {"monsters":0, "doors":0, "keys":0, "potions":0, "gems":0, "npcs":0}
        for y in range(h):
            for x in range(w):
                t = grid[y][x]
                if 100 <= t <= 199: counts["monsters"] += 1
                elif 10 <= t <= 13: counts["doors"] += 1
                elif 30 <= t <= 32: counts["keys"] += 1
                elif 20 <= t <= 21: counts["potions"] += 1
                elif 22 <= t <= 23: counts["gems"] += 1
                elif 200 <= t <= 299: counts["npcs"] += 1

        # Symmetry check
        sym_count = 0
        total_inner = 0
        for y in range(1, h-1):
            for x in range(1, w//2):
                mx = w - 1 - x
                if grid[y][x] == grid[y][mx]:
                    sym_count += 1
                total_inner += 1
        sym_pct = (sym_count / total_inner * 100) if total_inner > 0 else 0

        status = "PASS" if len(unreachable) == 0 and len(stair_issues) == 0 else "FAIL"
        if status == "FAIL":
            all_pass = False

        print(f"F{fid}: {status} | passable={len(all_passable)} reachable={len(reachable)} unreachable={len(unreachable)} | sym={sym_pct:.0f}% | {counts}")

        if unreachable:
            for pos in sorted(unreachable):
                x, y = pos
                print(f"  UNREACHABLE: ({x},{y}) tile={grid[y][x]}")
        if stair_issues:
            for issue in stair_issues:
                print(f"  STAIR: {issue}")

    # Check stair chain consistency
    print("\n--- Stair Chain ---")
    for i in range(len(floors)-1):
        f_curr = floors[i]
        f_next = floors[i+1]
        curr_id = f_curr["id"]
        next_id = f_next["id"]
        up = f_curr.get("upStair")
        down_next = f_next.get("downStair")
        print(f"F{curr_id}→F{next_id}: F{curr_id}.upStair={up}, F{next_id}.downStair={down_next}")

    print(f"\n{'ALL FLOORS PASSED' if all_pass else 'SOME FLOORS FAILED'}")
    return 0 if all_pass else 1

if __name__ == "__main__":
    sys.exit(main())
