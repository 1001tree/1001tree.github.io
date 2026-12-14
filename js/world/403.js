addLayer("403", {
    symbol: "/",
    resource: "",
    color: "#4A7FCF",
    update(diff) {
        if (player[403].select>=player[403].program.length)player[403].select=0
        if (player[403].select<0)player[403].select=player[403].program.length-1
    },
    startData() {
        return {
            unlocked: true,
            level: 0,
            scenario: 1,
            value: "",
            select: 0,
            program: [],
            cycleCount: 0,
            extra: ["","","","","","","","","","","","","",""],
            s: [true, "", ""], //左真右假
            log: "",
            hintTime: -999,
            hint: false,
            autoSolution: {0:[],101:[],102:[],103:[],104:[],201:[],202:[],203:[],204:[],301:[],302:[],303:[],304:[],401:[],402:[],403:[],404:[]},
            solution: {0:[],101:[],102:[],103:[],104:[],201:[],202:[],203:[],204:[],301:[],302:[],303:[],304:[],401:[],402:[],403:[],404:[]},
            saved: {0:[[],["","","","","","","","","","","","","",""]],101:[[],["","","","","","","","","","","","","",""]],102:[[],["","","","","","","","","","","","","",""]],103:[[],["","","","","","","","","","","","","",""]],104:[[],["","","","","","","","","","","","","",""]],201:[[],["","","","","","","","","","","","","",""]],202:[[],["","","","","","","","","","","","","",""]],203:[[],["","","","","","","","","","","","","",""]],204:[[],["","","","","","","","","","","","","",""]],301:[[],["","","","","","","","","","","","","",""]],302:[[],["","","","","","","","","","","","","",""]],303:[[],["","","","","","","","","","","","","",""]],304:[[],["","","","","","","","","","","","","",""]],401:[[],["","","","","","","","","","","","","",""]],402:[[],["","","","","","","","","","","","","",""]],403:[[],["","","","","","","","","","","","","",""]],404:[[],["","","","","","","","","","","","","",""]]},
            viewing: 0,
            w: false
        }
    },
    execute(c,str) { //执行一串命令
        let ret=str
        if (c===undefined) return
        if (c.length==0) return
        for (let i in c) {
            if (c[i] instanceof Array) {ret=layers[403].executeLoop(c[i],ret)}
            else ret=layers[403].executeCommand(c[i],ret)
            if (ret=="*")return "*"
        }
        return ret
    },
    executeLoop(c,str) { //循环执行一串命令直到执行前后没有变化
        if (c.length==0)return str
        let ret=str
        while (true) {
            let mret=layers[403].execute(c,ret)
            if (mret==ret) break
            else ret=mret
            if (ret.length>1e6) return "*"
        }
        return ret
    },
    executeCommand(c,str) { //执行单条命令
        let [x,y]=c.split("→")
        if (player[403].cycleCount++>262144)return "*"
        return str.replaceAll(x,y)
    },
    breakDown(c) {
        let r=[]
        c.forEach(i=>{
            if(i instanceof Array) {r.push("{");r=r.concat(layers[403].breakDown(i));r.push("}")}
            else r.push(i)
        })
        return r
    },
    assemble(a) {
        let r=[],h=0,f=false,t=[]
        for (let i in a){
            if (a[i]=="") continue
            if (a[i]=="}") h--
            if (h==0&&f==true) {f=false;r.push(layers[403].assemble(t));continue}
            if (f==true) t.push(a[i])
            if (a[i]=="{") h++
            if (a[i]=="{"&&f==false) {f=true;t=[]}
            else if (f==false) r.push(a[i])
        }
        return r
    },
    milestones: {
        0: {
            requirementDescription: "完成403中的第4关",
            done() {return player[403].grid[104]==true},
            onComplete() {player.main.points=player.main.points.add(1)}
        },
        1: {
            requirementDescription: "完成403中的第8关, 并完成世界!",
            done() {return player[403].grid[204]==true},
            onComplete() {completeWorld(this.layer)}
        },
        2: {
            requirementDescription: "完成403中的第12关, 还剩4关!",
            done() {return player[403].grid[304]==true},
            onComplete() {player.main.points=player.main.points.add(1)}
        },
        3: {
            requirementDescription: "完成403中的第16关, 恭喜通关!",
            done() {return player[403].grid[404]==true},
            onComplete() {player.main.points=player.main.points.add(2)}
        },
    },
    type: "none",
    tabFormat: [
        ["blank","36px"],
        ["display-text",function(){return player[403].level==0?"<h1>选 关 界 面</h1><br><h3>点击以进入关卡</h3>":data403[player[403].level][0]+`<br>${player[403].hint?"<br>提示: <br>"+data403[player[403].level][7]:""}`}],
        ["blank","14px"],
        ["clickables","1"],
        ["blank","10px"],
        ["clickables","2"],
        ["blank","10px"],
        ["row",[
            ["column",[
                ["clickables","6"],"blank",
                ["clickables","7"],"blank",
                ["clickables","8"],"blank",
                ["clickables","9"],
            ]],
            ["column",[
                ["clickables","4"],
                ["clickables","5"]
            ]],
        ]],
        ["blank","12px"],
        "grid",
        ["row",[["clickables",[3]],["clickables",[10]]]],
        ["blank","10px"],
        ["clickables",[11]],
        ["blank","8px"],
        ["clickables",[12]],
        ["blank","12px"],
        ["clickables",[13]],
        ["blank","8px"],
        ["clickables",[14]],
        ["clickables",[15]],
        ["blank","64px"],
        ["clickables",[16]],
        ["blank","16px"],
        ["clickables",[17]],
        ["blank","8px"],
        ["clickables",[18]],
        ["blank","32px"],
        ["clickables",[19]],
        ["blank","64px"],
        ["display-text",function(){
            if(player[403].level==0||player[403].viewing!=0)return ""
            else return `- 日志 -<br>${player[403].log}`}]
    ],
    clickables: {
        11: {
            title: "<h1>◀</h1>",
            display: "- 返回选关界面 -",
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: true,
            onClick() {
                player[403].saved[player[403].level]=[player[403].program,player[403].extra]
                player[403].level=0
                player[403].program=[]
                player[403].log=""
                player[403].extra=["","","","","","","","","","","","","",""]
                player[403].s=[true,"",""]
                player[403].hintTime=-999
                player[403].hint=false
                player[403].w=false
            },
            style() {return {"min-height":"88px","height":"88px","width":"110px","border-radius":"0px","color":"#10142A","background-color":"#F0F475","border":"4px solid #255072"}}
        },
        12: {
            title() {return ` <h2>关 卡 ${player[403].level%100+4*Math.floor(player[403].level/100)-4} </h2>`},
            display() {return ` <h3>- Level ${player[403].level%100+4*Math.floor(player[403].level/100)-4} ${player[403].grid[player[403].level]==false?"":"已通过! "}-</h3>`},
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick() {return player[403].grid[player[403].level]},
            onClick() {player[403].viewing=player[403].level},
            style() {return {"min-height":"88px","height":"88px","width":"160px","border-radius":"0px","color":"#10142A","background-color":`${player[403].grid[player[403].level]==false?"#EDDC60":"#70EF90"}`,"border":"4px solid #255072"}}
        },
        13: {
            title: "<h1>↺</h1>",
            display: "- 重试本关卡 -",
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program=[];player[403].log="";player[403].extra=layers[403].startData().extra;player[403].s=[true,"",""]},
            style() {return {"min-height":"88px","height":"88px","width":"112px","border-radius":"0px","color":"#1014A","background-color":"#A8FA77","border":"4px solid #255072"}}
        },
        14: {
            title: "<h1>▶</h1>",
            display: "- 运行测试程序 -",
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: true,
            onClick() {
                if (player[403].program.length==0) {player[403].log=`运行失败: 程序为空`;return}
                let h=0
                let v=true
                player[403].cycleCount=0
                player[403].program.forEach(i=>{
                    if (i=="{")h++
                    if (i=="}")h--
                    if (h<0)v=false
                })
                if (v==false||h>0) player[403].log=`运行失败: 程序不合法<br>原因: 存在未闭合的循环`
                else {
                    let u=data403[player[403].level][2]
                    let p=layers[403].assemble(player[403].program)
                    let f=true
                    let r=layers[403].execute(p,u[player[403].scenario][0])
                    if (r=="*"){player[403].log=`${u[0]==1?"":`测试点${i}: `}程序运行超时, 自动中断`;f=false;return}
                    if (r!=u[player[403].scenario][1]){player[403].log=`${u[0]==1?"":`测试点${player[403].scenario}: `}结果与目标不匹配<br>结果: ${layers[403].execute(p,u[player[403].scenario][0])}<br> ≠ ${u[player[403].scenario][1]}`;f=false;return}
                    for (let i=1;i<=u[0];i++){
                        r=layers[403].execute(p,u[i][0])
                        if (r=="*"){player[403].log=`${u[0]==1?"":`测试点${i}: `}程序运行超时, 自动中断`;f=false;break}
                        if (r!=u[i][1]){player[403].log=`${u[0]==1?"":`测试点${i}: `}结果与目标不匹配<br>结果: ${layers[403].execute(p,u[i][0])}<br> ≠ ${u[i][1]}`;f=false;break}
                    }
                    if (f==true){
                        makeParticles(WINWINWIN,90)
                        setGridData(403,player[403].level,true)
                        player[403].log="检验通过, 解法已自动记录; 可手动存档"
                        player[403].autoSolution[player[403].level]=[player[403].program,player[403].extra]
                    }
                }
            },
            style() {return {"min-height":"88px","height":"88px","width":"112px","border-radius":"0px","color":"#1014A","background-color":"#91F09F","border":"4px solid #255072"}}
        },
        15: {
            title: "<h1>💡</h1>",
            display() {return `${player[403].hint?"提示已于上方展示":((player[403].resetTime-player[403].hintTime>6)?"点击 以获取提示":"不妨再思考一下?<br>(再次点击以查看)")}`},
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: true,
            onClick() {
                if(player[403].resetTime-player[403].hintTime>6)player[403].hintTime=player[403].resetTime
                else player[403].hint=true
            },
            style() {return {"min-height":"88px","height":"88px","width":"112px","border-radius":"0px","color":"#1014A","background-color":"#43C376","border":"4px solid #255072"}}
        },
        21: {
            title() {return `<h2>←</h2>`},
            unlocked() {return player[403].level!=0&&data403[player[403].level][2][0]!=1&&player[403].viewing==0},
            canClick() {return player[403].scenario>1},
            onClick() {player[403].scenario--},
            style() {return {"min-height":"35px","height":"35px","width":"38px","border-radius":"1px","color":"#10140A","background-color":"#9A8FDF","border":"1px solid #295476"}}
        },
        22: {
            title() {return `<h3>${data403[player[403].level][2][0]==1?"":`测试点 ${player[403].scenario} | `}目标：${data403[player[403].level][2][player[403].scenario][0]} → ${data403[player[403].level][2][player[403].scenario][1]}</h3>`},
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: false,
            style() {return {"min-height":"35px","height":"35px","width":`${data403[player[403].level][2][0]==1?"680px":"600px"}`,"border-radius":"1px","color":"#10140A","background-color":"#9A8FDF","border":"1px solid #295476"}}
        },
        23: {
            title() {return `<h2>→</h2>`},
            unlocked() {return player[403].level!=0&&data403[player[403].level][2][0]!=1&&player[403].viewing==0},
            canClick() {return player[403].scenario<10},
            onClick() {player[403].scenario++},
            style() {return {"min-height":"35px","height":"35px","width":"38px","border-radius":"1px","color":"#10140A","background-color":"#9A8FDF","border":"1px solid #295476"}}
        },
        31: {
            title: "<h1>{</h1>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][3]&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,"{")},
            style() {return {"min-height":"82px","height":"82px","width":"82px","border-radius":"1px","color":"#10140A","background-color":"#5ADFC8","border":"3px solid #347486"}}            
        },
        32: {
            title: "<h1>}</h1>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][3]&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,"}")},
            style() {return {"min-height":"82px","height":"82px","width":"82px","border-radius":"1px","color":"#10140A","background-color":"#5ADFC8","border":"3px solid #347486"}}            
        },
        41: {
            title() {return ` > 程序 | 第${player[403].level%100+4*Math.floor(player[403].level/100)-4}关`},
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: false,
            style() {return {"min-height":"32px","height":"32px","width":"480px","border-radius":"0px","color":"#CCCCCF","background-color":"#030301","border":"2px solid #71717F","text-align":"left"}}
        },
        51: {
            title() {
                let text=""
                let inx=0
                let u=player[403].program
                for (let i in u){
                    if (i==player[403].select&&player[403].resetTime%1<0.6)text+="⊿&nbsp;&nbsp"
                    else text+="&nbsp;&nbsp;&nbsp;&nbsp&nbsp;&nbsp"
                    if (u[i]=="}")inx-=4
                    text+="&nbsp;".repeat(Math.max(inx,0))
                    if (u[i]=="{")inx+=4
                    text+=u[i]+"<br>"
                }
                return text
            },
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: false,
            style() {return {"min-height":"300px","height":`${player[403].program.length*24}px`,"width":"480px","border-radius":"0px","color":"#CCCCCF","background-color":"#030301","border":"2px solid #87889E","text-align":"left"}}
        },
        61: {
            title: "<h1>▲</h1>",
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].select--},
            style() {return {"min-height":"64px","height":"64px","width":"64px","border-radius":"0px","color":"#CCCCCF","background-color":"#405060","border":"2px solid #87889E","transform":"scale(1,1)"}}
        },
        71: {
            title: "<h1>←</h1>",
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(player[403].select--,1)},
            style() {return {"min-height":"72px","height":"72px","width":"64px","border-radius":"0px","color":"#CCCCCF","background-color":"#304050","border":"2px solid #87889E","transform":"scale(1,1)"}}
        },
        81: {
            title: "<h1>+</h1>",
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,"")},
            style() {return {"min-height":"72px","height":"72px","width":"64px","border-radius":"0px","color":"#CCCCCF","background-color":"#304050","border":"2px solid #87889E","transform":"scale(1,1)"}}
        },
        91: {
            title: "<h1>▼</h1>",
            unlocked() {return player[403].level!=0&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].select++},
            style() {return {"min-height":"64px","height":"64px","width":"64px","border-radius":"0px","color":"#CCCCCF","background-color":"#405060","border":"2px solid #87889E","transform":"scale(1,1)"}}
        },
        101: {
            title() {return data403[player[403].level][1][1]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][1][0]>=1&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,data403[player[403].level][1][1])},
            style() {return {"min-height":"82px","height":"82px","width":"82px","border-radius":"1px","color":"#10140A","background-color":"#5A8FDF","border":"3px solid #295476"}}
        },
        102: {
            title() {return data403[player[403].level][1][2]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][1][0]>=2&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,data403[player[403].level][1][2])},
            style() {return {"min-height":"82px","height":"82px","width":"82px","border-radius":"1px","color":"#10140A","background-color":"#5A8FDF","border":"3px solid #295476"}}
        },
        103: {
            title() {return data403[player[403].level][1][3]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][1][0]>=3&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,data403[player[403].level][1][3])},
            style() {return {"min-height":"82px","height":"82px","width":"82px","border-radius":"1px","color":"#10140A","background-color":"#5A8FDF","border":"3px solid #295476"}}
        },
        104: {
            title() {return data403[player[403].level][1][4]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][1][0]>=4&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,data403[player[403].level][1][4])},
            style() {return {"min-height":"82px","height":"82px","width":"82px","border-radius":"1px","color":"#10140A","background-color":"#5A8FDF","border":"3px solid #295476"}}
        },
        105: {
            title() {return data403[player[403].level][1][5]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][1][0]>=5&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,data403[player[403].level][1][5])},
            style() {return {"min-height":"82px","height":"82px","width":"82px","border-radius":"1px","color":"#10140A","background-color":"#5A8FDF","border":"3px solid #295476"}}
        },
        111: {
            title() {return player[403].extra[0]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=1&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[0])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        112: {
            title() {return player[403].extra[1]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=2&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[1])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        113: {
            title() {return player[403].extra[2]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=3&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[2])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        114: {
            title() {return player[403].extra[3]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=4&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[3])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        115: {
            title() {return player[403].extra[4]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=5&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[4])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        116: {
            title() {return player[403].extra[5]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=6&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[5])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        117: {
            title() {return player[403].extra[6]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=7&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[6])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        121: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=1&&player[403].viewing==0},
            canClick() {return player[403].extra[0]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[0])?"":v}`)
                player[403].extra[0]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        122: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=2&&player[403].viewing==0},
            canClick() {return player[403].extra[1]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[1])?"":v}`)
                player[403].extra[1]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        123: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=3&&player[403].viewing==0},
            canClick() {return player[403].extra[2]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[2])?"":v}`)
                player[403].extra[2]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        124: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=4&&player[403].viewing==0},
            canClick() {return player[403].extra[3]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[3])?"":v}`)
                player[403].extra[3]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        125: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=5&&player[403].viewing==0},
            canClick() {return player[403].extra[4]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[4])?"":v}`)
                player[403].extra[4]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        126: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=6&&player[403].viewing==0},
            canClick() {return player[403].extra[5]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[5])?"":v}`)
                player[403].extra[5]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        127: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=7&&player[403].viewing==0},
            canClick() {return player[403].extra[6]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[6])?"":v}`)
                player[403].extra[6]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        131: {
            title() {return player[403].extra[7]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=8&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[7])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        132: {
            title() {return player[403].extra[8]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=9&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[8])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        133: {
            title() {return player[403].extra[9]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=10&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[9])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        134: {
            title() {return player[403].extra[10]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=11&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[10])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        135: {
            title() {return player[403].extra[11]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=12&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[11])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        136: {
            title() {return player[403].extra[12]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=13&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[12])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        137: {
            title() {return player[403].extra[13]},
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=14&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].program.splice(++player[403].select,0,player[403].extra[13])},
            style() {return {"min-height":"82px","height":"82px","width":"96px","border-radius":"1px","color":"#10140A","background-color":"#5CA1B2","border":"3px solid #245877"}}
        },
        141: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=8&&player[403].viewing==0},
            canClick() {return player[403].extra[7]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[7])?"":v}`)
                player[403].extra[7]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        142: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=9&&player[403].viewing==0},
            canClick() {return player[403].extra[8]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[8])?"":v}`)
                player[403].extra[8]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        143: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=10&&player[403].viewing==0},
            canClick() {return player[403].extra[9]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[9])?"":v}`)
                player[403].extra[9]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        144: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=11&&player[403].viewing==0},
            canClick() {return player[403].extra[10]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[10])?"":v}`)
                player[403].extra[10]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        145: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=12&&player[403].viewing==0},
            canClick() {return player[403].extra[11]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[11])?"":v}`)
                player[403].extra[11]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        146: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=13&&player[403].viewing==0},
            canClick() {return player[403].extra[12]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[12])?"":v}`)
                player[403].extra[12]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        147: {
            title: "<h3>清 除</h3>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][6]>=14&&player[403].viewing==0},
            canClick() {return player[403].extra[13]!=""},
            onClick() {
                player[403].program=player[403].program.map(v=>`${(v==player[403].extra[13])?"":v}`)
                player[403].extra[13]=""
            },
            style() {return {"min-height":"38px","height":"38px","width":"96px","border-radius":"3px","color":"#20241A","background-color":"#6CA1D2","border":"2px solid #265A7F"}}
        },
        151: {
            title() {return `当前查看第 ${player[403].level%100+4*Math.floor(player[403].level/100)-4} 关解法 | 点击此处返回关卡`},
            unlocked() {return player[403].viewing!=0},
            canClick: true,
            onClick() {
                player[403].level=player[403].viewing
                player[403].viewing=0
                player[403].w=false
            },
            style() {return {"min-height":"60px","height":"60px","width":"600px","border-radius":"2px","color":"#10140A","background-color":"#8BCFF8","border":"1px solid #295476"}}
        },
        161: {
            title() {return `<h2>${data403[player[403].level][5][1]}</h2>`},
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>=1&&player[403].viewing==0},
            canClick: true,
            onClick() {
                if(player[403].s[0]&&player[403].s[1].length<4)player[403].s[1]+=data403[player[403].level][5][1]
                if(!player[403].s[0]&&player[403].s[2].length<4)player[403].s[2]+=data403[player[403].level][5][1]
            },
            style() {return {"min-height":"76px","height":"76px","width":"76px","border-radius":"1px","color":"#10140A","background-color":"#80B08F","border":"3px solid #90626A"}}
        },
        162: {
            title() {return `<h2>${data403[player[403].level][5][2]}</h2>`},
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>=2&&player[403].viewing==0},
            canClick: true,
            onClick() {
                if(player[403].s[0]&&player[403].s[1].length<4)player[403].s[1]+=data403[player[403].level][5][2]
                if(!player[403].s[0]&&player[403].s[2].length<4)player[403].s[2]+=data403[player[403].level][5][2]
            },
            style() {return {"min-height":"76px","height":"76px","width":"76px","border-radius":"1px","color":"#10140A","background-color":"#80B08F","border":"3px solid #90626A"}}
        },
        163: {
            title() {return `<h2>${data403[player[403].level][5][3]}</h2>`},
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>=3&&player[403].viewing==0},
            canClick: true,
            onClick() {
                if(player[403].s[0]&&player[403].s[1].length<4)player[403].s[1]+=data403[player[403].level][5][3]
                if(!player[403].s[0]&&player[403].s[2].length<4)player[403].s[2]+=data403[player[403].level][5][3]
            },
            style() {return {"min-height":"76px","height":"76px","width":"76px","border-radius":"1px","color":"#10140A","background-color":"#80B08F","border":"3px solid #90626A"}}
        },
        164: {
            title() {return `<h2>${data403[player[403].level][5][4]}</h2>`},
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>=4&&player[403].viewing==0},
            canClick: true,
            onClick() {
                if(player[403].s[0]&&player[403].s[1].length<4)player[403].s[1]+=data403[player[403].level][5][4]
                if(!player[403].s[0]&&player[403].s[2].length<4)player[403].s[2]+=data403[player[403].level][5][4]
            },
            style() {return {"min-height":"76px","height":"76px","width":"76px","border-radius":"1px","color":"#10140A","background-color":"#80B08F","border":"3px solid #90626A"}}
        },
        165: {
            title() {return `<h2>${data403[player[403].level][5][5]}</h2>`},
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>=5&&player[403].viewing==0},
            canClick: true,
            onClick() {
                if(player[403].s[0]&&player[403].s[1].length<4)player[403].s[1]+=data403[player[403].level][5][5]
                if(!player[403].s[0]&&player[403].s[2].length<4)player[403].s[2]+=data403[player[403].level][5][5]
            },
            style() {return {"min-height":"76px","height":"76px","width":"76px","border-radius":"1px","color":"#10140A","background-color":"#80B08F","border":"3px solid #90626A"}}
        },
        171: {
            title: "<h1>X</h1>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>0&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].s[1]=""},
            style() {return {"min-height":"72px","height":"72px","width":"48px","border-radius":"2px","color":"#10140A","background-color":"#9092E1","border":"3px solid #243A37"}}
        },
        172: {
            title() {return `<h2>${player[403].s[1]}</h2>`},
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>0&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].s[0]=true},
            style() {return {"min-height":"72px","height":"72px","width":"140px","border-radius":"2px","color":"#10140A","background-color":`${player[403].s[0]?"#92B7F0":"#777470"}`,"border":"3px solid #243A37"}}
        },
        173: {
            title: "<h1>→</h1>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>0&&player[403].viewing==0},
            canClick: true,
            onClick() {
                if (player[403].s[1]==""){player[403].log="组装命令失败<br>原因: 被替换的部分不能为空";return}
                let existed=false
                player[403].extra.forEach(v=>{if(v==`${player[403].s[1]}→${player[403].s[2]}`)existed=true})
                if (existed==true) {player[403].log="组装命令失败<br>原因: 此命令已存在"; return}
                let success=false
                for(let i=0;i<data403[player[403].level][6];i++){
                    if (player[403].extra[i]==""){success=true;player[403].extra[i]=`${player[403].s[1]}→${player[403].s[2]}`;player[403].s=[true,"",""];break}
                }
                if (success==false) player[403].log="组装命令失败<br>原因: 没有空位保存该命令"
            },
            style() {return {"min-height":"80px","height":"80px","width":"80px","border-radius":"40px","color":"#10140A","background-color":"#B1CAFF","border":"3px solid #C0B2FA"}}
        },
        174: {
            title() {return `<h2>${player[403].s[2]}</h2>`},
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>0&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].s[0]=false},
            style() {return {"min-height":"72px","height":"72px","width":"140px","border-radius":"2px","color":"#10140A","background-color":`${player[403].s[0]?"#777470":"#92B7F0"}`,"border":"3px solid #243A37"}}
        },
        175: {
            title: "<h1>X</h1>",
            unlocked() {return player[403].level!=0&&data403[player[403].level][5][0]>0&&player[403].viewing==0},
            canClick: true,
            onClick() {player[403].s[2]=""},
            style() {return {"min-height":"72px","height":"72px","width":"48px","border-radius":"2px","color":"#10140A","background-color":"#9092E1","border":"3px solid #243A37"}}
        },
        181: {
            title: "<h2>点击加载 自动存档</h2>",
            display: "此存档自动记录最近一次通过测试的解法, 每次通过自动覆盖",
            unlocked() {return player[403].viewing!=0},
            canClick: true,
            onClick() {
                if ((player[403].autoSolution[player[403].viewing]||[]).length!=0){
                    player[403].extra=[...player[403].autoSolution[player[403].viewing][1]]
                    player[403].program=[...player[403].autoSolution[player[403].viewing][0]]
                    player[403].log="已加载自动存档"
                }
                else player[403].log="自动存档为空, 加载失败"
                player[403].viewing=0
            },
            style() {return {"height":"100px","width":"300px","border-radius":"3px","color":"#10140A","background-color":"#ABD2EF","border":"3px solid #4A7782"}}
        },
        182: {
            title() {return player[403].solution[player[403].viewing].length==0?"<h2>手动存档为空</h2>":"<h2>点击加载 手动存档</h2>"},
            display: "此存档可永久保存解法, 使用下方按钮存档",
            unlocked() {return player[403].viewing!=0},
            canClick() {return player[403].solution[player[403].viewing].length!=0},
            onClick() {
                player[403].extra=[...player[403].solution[player[403].viewing][1]]
                player[403].program=[...player[403].solution[player[403].viewing][0]]
                player[403].log="已加载自动存档"
                player[403].viewing=0
            },
            style() {return {"height":"100px","width":"300px","border-radius":"3px","color":"#10140A","background-color":"#ABD2EF","border":"3px solid #4A7782"}}
        },
        191: {
            title() {return player[403].w?"<h1>已覆盖!</h1>":"<h2>自动存档 → 手动存档</h2>"},
            display: "将本次自动存档的内容写入手动存档(将被覆盖!)",
            unlocked() {return player[403].viewing!=0},
            canClick: true,
            onClick() {
                player[403].solution=JSON.parse(JSON.stringify(player[403].autoSolution))
                player[403].w=true
            },
            style() {return {"min-height":"80px","height":"80px","width":"600px","border-radius":"2px","color":"#10140A","background-color":"#8BCFF8","border":"1px solid #295476"}}
        },
    },
    grid: {
        rows: 4,
        cols: 4,
        getStartData(){return false},
        getUnlocked(){return player[403].level==0},
        getCanClick(data,id){
            if (id==101) return true
            return id%100==1?getGridData(403,id-97):getGridData(403,id-1)
        },
        onClick(data,id){
            player[403].level=id
            player[403].scenario=data403[id][4]
            player[403].extra=player[403].saved[id][1]
            player[403].program=player[403].saved[id][0]
        },
        getTitle(data,id){return `<h1>${id%100+4*Math.floor(id/100)-4}</h1>`},
        getStyle(data,id){
            let bgColor="#777A7F"
            if (id==101||player[403].grid[`${id%100==1?id-97:(id-1)}`]==true) bgColor=RGBtoHEX([70,100,140].map(v=>Math.floor(v*(Math.min(1.2+0.55*Math.sin(player[403].resetTime*3),255)))))
            if (data==true) bgColor="#1E9E7E"
            return {"height":"106px","width":"106px","border":"4px solid #45C0A2","border-radius":"3px","margin":"19px","background-color":`${bgColor}`}
        }
    },
    
    layerShown() { return getGridData('main', this.layer) && (!options.hideWorld || !player.world[this.layer]) && (!options[`line${Math.floor(this.layer / 100)}`]) },
    tooltip: "\\"
});
