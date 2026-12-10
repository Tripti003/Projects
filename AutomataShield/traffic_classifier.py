
from network_traffic import generate_traffic

# Generate network events
events = generate_traffic(10)

# Convert events into DFA symbols
symbols = ""

print("AUTOMATASHIELD - TRAFFIC CLASSIFICATION")
print("=" * 50)

for event in events:

    if event["type"] == "Normal":
        symbol = "A"
    else:
        symbol = "F"

    symbols += symbol

    print(event["source_ip"], "|",
          event["protocol"], "|",
          event["type"], "|", symbol)

print("\nGenerated DFA Input:")
print(symbols)
