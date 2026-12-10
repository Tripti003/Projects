
import random

def generate_traffic(count=10, mode="random"):

    traffic = []

    for i in range(count):

        if mode == "attack" and 3 <= i <= 5:
            event_type = "Suspicious"

        elif mode == "normal":
            event_type = "Normal"

        else:
            event_type = random.choice(["Normal", "Suspicious"])

        event = {
            "source_ip": f"192.168.1.{random.randint(2, 254)}",
            "destination_ip": f"10.0.0.{random.randint(2, 254)}",
            "port": random.choice([80, 443, 22, 53, 8080]),
            "protocol": random.choice(["TCP", "UDP"]),
            "type": event_type
        }

        traffic.append(event)

    return traffic


if __name__ == "__main__":

    events = generate_traffic(10)

    print("AUTOMATASHIELD - NETWORK TRAFFIC")
    print("=" * 55)

    for i, event in enumerate(events, start=1):

        print(f"\nEvent {i}")
        print("Source IP:", event["source_ip"])
        print("Destination IP:", event["destination_ip"])
        print("Port:", event["port"])
        print("Protocol:", event["protocol"])
        print("Type:", event["type"])
