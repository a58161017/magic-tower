"""Simulate player progression through all 10 floors to verify balance."""
import json, math

with open("game1-modern-tower/data/monsters.json", "r", encoding="utf-8") as f:
    monsters = json.load(f)

with open("game1-modern-tower/data/items.json", "r", encoding="utf-8") as f:
    items = json.load(f)

with open("game1-modern-tower/data/floors/all-floors.json", "r", encoding="utf-8") as f:
    floors = json.load(f)

# Player starting stats
player = {"hp": 1000, "atk": 10, "def": 10, "gold": 0, "keys": {"yellow": 1, "blue": 0, "red": 0}}

def calc_damage(p_atk, p_def, m):
    """Calculate damage player takes from fighting a monster."""
    player_hit = p_atk - m["def"]
    if player_hit <= 0:
        return float('inf')  # Can't damage monster
    monster_hit = m["atk"] - p_def
    if monster_hit <= 0:
        return 0  # Monster can't damage player
    turns = math.ceil(m["hp"] / player_hit)
    damage = monster_hit * (turns - 1)
    return damage

print("=" * 80)
print("BALANCE SIMULATION - Player progression through all 10 floors")
print("=" * 80)

for floor_num in range(1, 11):
    floor_data = floors[str(floor_num)]
    grid = floor_data["tiles"]

    # Count items and monsters on this floor
    floor_monsters = {}
    floor_items = {"potions": [], "gems_atk": 0, "gems_def": 0, "keys_y": 0, "keys_b": 0, "keys_r": 0, "doors_y": 0, "doors_b": 0, "doors_r": 0}

    for y in range(len(grid)):
        for x in range(len(grid[0])):
            t = grid[y][x]
            if 100 <= t <= 199:
                mid = str(t)
                floor_monsters[mid] = floor_monsters.get(mid, 0) + 1
            elif t == 20:
                floor_items["potions"].append(200)
            elif t == 21:
                floor_items["potions"].append(500)
            elif t == 22:
                floor_items["gems_atk"] += 1
            elif t == 23:
                floor_items["gems_def"] += 1
            elif t == 30:
                floor_items["keys_y"] += 1
            elif t == 31:
                floor_items["keys_b"] += 1
            elif t == 32:
                floor_items["keys_r"] += 1
            elif t == 10:
                floor_items["doors_y"] += 1
            elif t == 11:
                floor_items["doors_b"] += 1
            elif t == 12:
                floor_items["doors_r"] += 1

    print(f"\n{'='*60}")
    print(f"FLOOR {floor_num}F - {floor_data['name']}")
    print(f"Player BEFORE: HP={player['hp']} ATK={player['atk']} DEF={player['def']} Gold={player['gold']}")
    print(f"Keys: Y={player['keys']['yellow']} B={player['keys']['blue']} R={player['keys']['red']}")
    print(f"Items: potions={floor_items['potions']}, ATK gems={floor_items['gems_atk']}, DEF gems={floor_items['gems_def']}")
    print(f"Keys found: Y={floor_items['keys_y']} B={floor_items['keys_b']} R={floor_items['keys_r']}")
    print(f"Doors: Y={floor_items['doors_y']} B={floor_items['doors_b']} R={floor_items['doors_r']}")

    # Collect gems first (assume player can route to get them before fighting)
    player["atk"] += floor_items["gems_atk"] * 3
    player["def"] += floor_items["gems_def"] * 3
    if floor_items["gems_atk"] > 0 or floor_items["gems_def"] > 0:
        print(f"  [Gems] ATK+{floor_items['gems_atk']*3} DEF+{floor_items['gems_def']*3} -> ATK={player['atk']} DEF={player['def']}")

    # Collect keys
    player["keys"]["yellow"] += floor_items["keys_y"]
    player["keys"]["blue"] += floor_items["keys_b"]
    player["keys"]["red"] += floor_items["keys_r"]

    # Fight monsters (sorted by damage taken, fight easiest first)
    total_damage = 0
    total_gold = 0
    fight_details = []

    for mid, count in sorted(floor_monsters.items()):
        m = monsters.get(mid)
        if not m:
            print(f"  WARNING: Monster {mid} not found in monsters.json!")
            continue
        dmg = calc_damage(player["atk"], player["def"], m)
        for i in range(count):
            if dmg == float('inf'):
                fight_details.append(f"  [CANNOT FIGHT] {m['name']}(#{mid}) - player ATK {player['atk']} <= monster DEF {m['def']}")
            else:
                total_damage += dmg
                total_gold += m["gold"]
                fight_details.append(f"  [Fight] {m['name']}(#{mid}): ATK{m['atk']}/DEF{m['def']}/HP{m['hp']} -> {dmg} dmg, +{m['gold']}g")

    for detail in fight_details:
        print(detail)

    player["hp"] -= total_damage
    player["gold"] += total_gold
    print(f"  Total combat damage: {total_damage} HP, earned {total_gold} gold")

    # Collect potions after fighting
    total_heal = sum(floor_items["potions"])
    player["hp"] += total_heal
    if total_heal > 0:
        print(f"  [Heal] +{total_heal} HP from potions")

    print(f"Player AFTER: HP={player['hp']} ATK={player['atk']} DEF={player['def']} Gold={player['gold']}")

    if player["hp"] <= 0:
        print(f"\n  *** PLAYER DEAD at {floor_num}F! HP={player['hp']} ***")
        break

# Shop simulation: can the player afford shop at 4F?
print(f"\n{'='*60}")
print("SHOP ANALYSIS")
print(f"Gold available at 4F: ~{sum(monsters.get(mid, {}).get('gold', 0) * 3 for mid in ['100'])} from 1F + more")
print(f"Shop base price: 25 gold")
print(f"Final stats: HP={player['hp']} ATK={player['atk']} DEF={player['def']} Gold={player['gold']}")
