class A {
  name = "sid";
  constructor() {}
  setName(name: string) {
    this.name = name;
  }
}
const a = new A();
a.name = "mike";
const b = new A();
console.log("b->", b.name);
