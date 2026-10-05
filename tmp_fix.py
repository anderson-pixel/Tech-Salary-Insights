path = 'src/sections/OverviewSection.tsx'
s = open(path,'r',encoding='utf-8').read()
old = '''               seniorityGrowth
                 ? ${seniorityGrowth.series.label} ·  ? .
                 : 'Sem dados de senioridade.''''
new = '''               seniorityGrowth
                 ? ${seniorityGrowth.series.label == 'Outro' ? 'Outro(Techlead)' : seniorityGrowth.series.label} ·  ? .
                 : 'Sem dados de senioridade.''''
if old in s:
    s = s.replace(old, new)
    open(path,'w',encoding='utf-8').write(s)
    print('ok')
else:
    print('no')
