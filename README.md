# limits-bar

Mod pentru Claude Code care afișează, în dreapta rândului de mod din footer (`⏵⏵ auto mode on ...`), trei bare colorate: limita pe 5 ore și limita săptămânală ale abonamentului (procent folosit + timp până la resetare), plus contextul curent al conversației și cât mai rămâne până la auto-compact.

```
5h ███░░░░░░░ 31% 2h14m  săpt ██████░░░░ 58% 3z5h  ctx ███░░░░░░░ 31% 52k/200k compact -113k
```

Segmentul `ctx`: bara și procentul arată cât s-a umplut din pragul de auto-compact (la 100% rulează `/compact` automat), `52k/200k` sunt tokenii folosiți din fereastra modelului, `compact -113k` e cât mai rămâne până la auto-compact; `(compact off)` dacă auto-compact e dezactivat.

Culori: verde sub 70%, galben 70–89%, roșu de la 90%. Cifrele vin din ultimul răspuns al modelului, deci barele apar după primul mesaj din sesiune. Fără abonament cu limite, barele nu apar.

## Instalare

În Claude Code, la prompt:

```
/plugin install limits-bar --marketplace BrTDevil/claude-limits-bar
```

Din shell:

```
claude plugin install limits-bar --marketplace BrTDevil/claude-limits-bar
```

