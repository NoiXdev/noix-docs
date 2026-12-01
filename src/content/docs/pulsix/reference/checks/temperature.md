---
title: Temperature check
description: Reads the temperature sensors the operating system exposes, one reading per sensor.
sidebar:
  label: Temperature
  order: 20
---

The temperature check reads every temperature sensor the operating system exposes and reports
one reading per sensor, plus the number of sensors for the host. Its plugin is `temperature`
and it runs on the host's own agent. It is not set up for new organizations: you add it where
you want it. In the check form's plugin picker it is called *Temperature*.

## When to use it

- Catch a processor, chipset or drive that runs hot, for example because a fan failed or the
  room is too warm.
- Compare a sensor against the limits its hardware declares, where it declares them.

The check only reads. It never changes fan speeds or any other setting. A host without
temperature sensors, such as most virtual machines, shows *collection failed*, so add the
check only to hosts that have sensors.

## Platforms

| System | What is read | Limits (`temp.high_celsius`, `temp.critical_celsius`) |
|---|---|---|
| Linux | The hardware monitoring sensors (hwmon). Only on a system without any of those (some single-board computers), the thermal zones instead. | Reported by hwmon sensors that declare them. Thermal zones report none. |
| macOS | The sensors macOS exposes. Intel Macs report four-letter sensor keys such as `TC0P`; Macs with Apple silicon report the names macOS gives its sensors. | None. |
| Windows | The ACPI thermal zones. Many PCs and most virtual machines expose none, and then the check shows *collection failed*. | None. |

Sensor names on Linux are the chip's name and the sensor's label, joined with `_`, lower
case, spaces replaced by `_`: for example `coretemp_core_0`, `coretemp_package_id_0` or
`nvme_composite`. A sensor without a label is named after its chip alone.

On Linux a drive's own sensor (the `drivetemp` driver) is read like any other, and reading
it can keep a spinning disk from going to sleep. If your disks should spin down, leave those
sensors out with a **sensors** list. To watch disk temperatures without waking a disk, use the
[SMART check](/pulsix/reference/checks/smart/), which leaves a sleeping disk asleep.

An agent from before these hardware checks existed does not run them: they show no readings
on the host page until the agent is updated, while its other checks keep running (see
[Older agents](/pulsix/reference/checks/how-checks-work/#older-agents)).

The check needs no extra software. See [Platforms](/pulsix/reference/checks/platforms/) for
every plugin side by side.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding, on or off)
are described on [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `sensors` | Sensors (one per line, empty means every sensor) | list (one entry per line in the form) | empty: every sensor | At most 64 entries, each non-empty, at most 255 bytes, no control characters |

**sensors** limits the check to the sensors you list, by the names the check reports them
under (see [Readings](#readings)), including a `#2`, `#3` suffix. Empty means every sensor the
host has. A name the host does not have is not an error as long as at least one entry matches.
If nothing matches, `temp.sensors` shows *collection failed* (see [Errors](#errors)).
`temp.sensors` on the host is reported whatever the list says.

### In the web interface

Add a check, pick *Temperature* in the plugin picker, and either leave **Sensors** empty to
read every sensor, or list the ones you want:

| Field | Value |
|---|---|
| Plugin | Temperature |
| Key | `temperature` |
| Sensors | `coretemp_package_id_0`<br>`nvme_composite` |

To find the names, add the check with **Sensors** empty first: the host page then lists every
sensor the host reports.

### In agent.yaml

The check can also be defined on the host itself, in the agent's `agent.yaml`:

```yaml
checks:
  local-temperature:
    plugin: temperature
    interval_seconds: 60
    params:
      sensors:
        - coretemp_package_id_0
        - nvme_composite
```

Leave out `params` to read every sensor. The rules for local checks are on
[Checks: defined on the host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `temp.celsius` | each sensor (item = sensor name) | °C | The sensor's current temperature |
| `temp.high_celsius` | each sensor | °C | The high limit the hardware itself declares for this sensor. Only for sensors that declare one |
| `temp.critical_celsius` | each sensor | °C | The critical limit the hardware itself declares for this sensor. Only for sensors that declare one |
| `temp.sensors` | the host | count | The number of sensors reported this round, after the **sensors** list |

- **Sensor names.** Each sensor is an item named after it. When two sensors have the same
  name, the first keeps it and the later ones get `#2`, `#3`, and so on, in the order the
  system lists them. A hardware change that reorders the sensors can therefore move readings
  between the `#n` items.
- **Limits.** A limit of 0 counts as not declared and is not reported. If a sensor stops
  declaring a limit while it still reports its temperature, the limit shows *collection
  failed* with "temp.high_celsius is no longer reported" (or "temp.critical_celsius is no
  longer reported") instead of its last value. After 24 hours without the limit the agent
  stops reporting this error; the old value is then shown as *No longer reported*, is no
  longer judged, and is forgotten after the item expiry period. **Forget** on its row removes
  it at once (see [Forgetting an item](/pulsix/user/items/#forgetting-an-item)). The agent
  keeps this memory only while it runs: after a restart it starts afresh.
- Every sensor the check reports is also a discovered item, which you can ignore without
  stopping its readings — see [Items and decisions](/pulsix/user/items/) and
  [Items](/pulsix/reference/checks/how-checks-work/#items).

## Default rules

No default rules. Example rules:

- `temp.celsius > 85` — a sensor is running hot.
- `temp.celsius >= temp.high_celsius` — a sensor has reached the high limit its hardware
  declares. A sensor without a declared limit never matches.
- `temp.sensors < 4` — fewer sensors than the host normally has (set the number to yours),
  for example after a driver stopped loading.

## Errors

| Where | Text | What to do |
|---|---|---|
| `temp.sensors` | "no temperature sensors found", possibly after the system's own reason | The host has no sensor the system exposes, or none matches the **sensors** list. Check the names on the host page, or remove the check from hosts without sensors. The next round that finds a sensor replaces the error with the count. |
| `temp.high_celsius`, `temp.critical_celsius` | "temp.high_celsius is no longer reported", "temp.critical_celsius is no longer reported" | The sensor stopped declaring the limit. See [Readings](#readings). |

Other problems with single sensors are not shown on the host page but written to the agent's
log, at most once an hour while they stay the same: a sensor without a name, a sensor
whose reading is not a finite number, a limit that is not a finite number, and a sensor name
longer than 512 bytes or containing a control character. The rest of the sensors keep
reporting.

How *collection failed* and partial failures work in general is on
[How checks work](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**Warn when a processor runs hot.** On a Linux server, add a `temperature` check with
**Sensors** set to `coretemp_package_id_0`, and a rule `temp.celsius > 85` with severity
*warn* for 5 minutes, and `temp.celsius > 95` with severity *crit*.

**Let the disks sleep.** On a Linux file server with spinning disks, list only the processor
and board sensors in **sensors**, so that the drives' own sensors (named `drivetemp`,
`drivetemp#2`, and so on) are not read. Watch the
disks with a [SMART check](/pulsix/reference/checks/smart/) instead, whose
`smart.temperature_celsius` waits while a disk sleeps.

**Defined on the host.**

```yaml
checks:
  local-temperature:
    plugin: temperature
    interval_seconds: 120
```

## Related pages

- [Watching hardware](/pulsix/user/monitoring/#watching-hardware)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Platforms](/pulsix/reference/checks/platforms/)
- [SMART check](/pulsix/reference/checks/smart/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Rule expression syntax](/pulsix/reference/rule-expression-syntax/)
