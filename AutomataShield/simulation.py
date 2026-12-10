
from network_traffic import generate_traffic
from dfa_detector import detect_attack

print("=" * 50)
print("          AUTOMATASHIELD")
print("   NETWORK ATTACK PATTERN SIMULATOR")
print("=" * 50)

# Generate network traffic
print("\nSELECT SIMULATION MODE")
print("1. Normal Traffic")
print("2. Attack Traffic")
print("3. Random Traffic")

choice = input("\nEnter your choice (1-3): ")

if choice == "1":
    mode = "normal"
elif choice == "2":
    mode = "attack"
elif choice == "3":
    mode = "random"
else:
    print("Invalid choice! Defaulting to Random Traffic.")
    mode = "random"

events = generate_traffic(10, mode)
traffic = ""


print("\nGENERATED NETWORK TRAFFIC")
print("=" * 95)

print(f"{'EVENT':<8} {'SOURCE IP':<18} {'DESTINATION IP':<18} {'PORT':<8} {'PROTOCOL':<10} {'TYPE':<12} {'SYMBOL'}")
print("-" * 95)

# Classify network events
for i, event in enumerate(events, start=1):


    symbol = "A" if event["type"] == "Normal" else "F"
    traffic += symbol
    
    print(f"{i:<8} {event['source_ip']:<18} "
          f"{event['destination_ip']:<18} "
          f"{event['port']:<8} "
          f"{event['protocol']:<10} "
          f"{event['type']:<12} {symbol}")

# Calculate traffic statistics
normal_count = sum(1 for event in events if event["type"] == "Normal")
suspicious_count = sum(1 for event in events if event["type"] == "Suspicious")

total_events = len(events)
suspicious_percentage = (suspicious_count / total_events) * 100

print("\nNETWORK TRAFFIC STATISTICS")
print("-" * 40)
print("Total Events       :", total_events)
print("Normal Events      :", normal_count)
print("Suspicious Events  :", suspicious_count)
print("Suspicious Traffic :", f"{suspicious_percentage:.1f}%")


# Display DFA input
print("\nDFA INPUT SEQUENCE:", traffic)

# Run DFA detection
result = detect_attack(traffic,events)

print("\n====================================")
print("FINAL SIMULATION RESULT")

if result:
    print("SUSPICIOUS PATTERN DETECTED!")
else:
    print("NO SUSPICIOUS PATTERN DETECTED!")

print("====================================")
